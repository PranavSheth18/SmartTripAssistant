"""RAG service orchestrating embeddings, retrieval, and LLM generation."""

import json
import re
from typing import Dict, Any, Optional

from django.db import transaction

from .models import ChatSession, ChatMessage
from .embedding_service import get_embedding_service
from .vector_store import get_vector_store
from .context_manager import get_context_manager
from trips.gemini_service import GeminiService


class RAGService:
    """
    Retrieval-Augmented Generation service.
    Coordinates context retrieval, embedding storage, and LLM generation.
    """

    def __init__(self):
        self.embedding_service = get_embedding_service()
        self.vector_store = get_vector_store()
        self.context_manager = get_context_manager()
        self.gemini_service = GeminiService()

    def chat_with_context(
        self,
        chat_session: ChatSession,
        user_message: str
    ) -> Dict[str, Any]:
        """
        Process a user message with RAG context and generate AI response.
        """
        # Pull trip data once for downstream logic
        trip_data = None
        current_trip_days = None
        if chat_session.trip:
            try:
                trip_data = chat_session.trip.itinerary
                if isinstance(trip_data, str):
                    trip_data = json.loads(trip_data)
                if trip_data:
                    print(
                        f"✓ Loaded trip data for chat {chat_session.id}: "
                        f"{trip_data.get('trip_overview', {}).get('destination', 'Unknown')}"
                    )
                    if trip_data.get('daily_itinerary'):
                        current_trip_days = len(trip_data.get('daily_itinerary'))
            except Exception as e:
                print(f"✗ Error loading trip data: {e}")
                trip_data = None
        else:
            print(f"ℹ Chat {chat_session.id} not linked to any trip")

        # Check if this is an itinerary modification request
        has_itinerary = (
            trip_data and isinstance(trip_data, dict) and trip_data.get('daily_itinerary')
        )

        if has_itinerary:
            modification_intent = self._classify_modification_intent(
                user_message,
                current_trip_days=current_trip_days
            )

            # Fallback to regex/LLM hybrid if primary classifier is uncertain
            if not modification_intent:
                modification_intent = self._detect_modification_intent(
                    user_message,
                    current_trip_days=current_trip_days
                )

            if modification_intent:
                print(f"🔍 Detected modification intent: {modification_intent}")
                return self._handle_itinerary_modification(
                    chat_session=chat_session,
                    user_message=user_message,
                    modification_type=modification_intent
                )

        # Continue with regular RAG flow if not a modification request
        context = self.context_manager.get_relevant_context(
            chat_session_id=chat_session.id,
            user_query=user_message,
            trip_data=trip_data
        )

        # Log context retrieval
        print("📊 Context retrieved:")
        print(f"  - Recent messages: {len(context.get('recent_messages', []))}")
        print(f"  - Semantic matches: {len(context.get('semantic_matches', []))}")
        print(f"  - Has trip context: {context.get('trip_summary') is not None}")
        print(f"  - Total tokens: {context.get('total_tokens', 0)}")

        # Build enhanced prompt with context
        enhanced_prompt = self.context_manager.build_context_prompt(
            context=context,
            user_query=user_message
        )

        # Generate response using Gemini
        try:
            response_text = self._generate_response(enhanced_prompt)
        except Exception as e:
            print(f"Error generating response: {e}")
            response_text = (
                "I apologize, but I encountered an error processing your request. "
                "Please try again or rephrase your question."
            )

        # Save messages and embeddings in a transaction
        with transaction.atomic():
            user_message_obj = ChatMessage.objects.create(
                chat_session=chat_session,
                sender=ChatMessage.Sender.USER,
                message_text=user_message,
                metadata={'context_tokens': context.get('total_tokens', 0)}
            )

            assistant_message_obj = ChatMessage.objects.create(
                chat_session=chat_session,
                sender=ChatMessage.Sender.GEMINI,
                message_text=response_text,
                metadata={
                    'source': 'rag',
                    'content_type': 'plain',
                    'context_used': {
                        'recent_count': len(context.get('recent_messages', [])),
                        'semantic_count': len(context.get('semantic_matches', [])),
                        'has_trip_context': context.get('trip_summary') is not None
                    }
                }
            )

            # Store embeddings asynchronously (in background after response)
            self._store_message_embeddings(user_message_obj, assistant_message_obj)

        return {
            'user_message_obj': user_message_obj,
            'assistant_message_obj': assistant_message_obj,
            'context_used': context
        }

    def _generate_response(self, prompt: str) -> str:
        """Generate response using Gemini."""
        try:
            response = self.gemini_service.model.generate_content(prompt)
            return response.text.strip()
        except Exception as e:
            raise RuntimeError(f"Gemini API error: {str(e)}")

    def _store_message_embeddings(
        self,
        user_message: ChatMessage,
        assistant_message: ChatMessage
    ):
        """
        Generate and store embeddings for both messages.
        """
        try:
            user_embedding = self.embedding_service.generate_embedding(
                user_message.message_text
            )
            assistant_embedding = self.embedding_service.generate_embedding(
                assistant_message.message_text
            )

            self.vector_store.add_message(
                message_id=user_message.id,
                chat_session_id=user_message.chat_session_id,
                text=user_message.message_text,
                embedding=user_embedding,
                sender='user',
                timestamp=user_message.created_at.isoformat(),
                trip_id=user_message.chat_session.trip_id
            )

            self.vector_store.add_message(
                message_id=assistant_message.id,
                chat_session_id=assistant_message.chat_session_id,
                text=assistant_message.message_text,
                embedding=assistant_embedding,
                sender='gemini',
                timestamp=assistant_message.created_at.isoformat(),
                trip_id=assistant_message.chat_session.trip_id
            )

            user_message.metadata['embedding_stored'] = True
            assistant_message.metadata['embedding_stored'] = True
            user_message.save(update_fields=['metadata'])
            assistant_message.save(update_fields=['metadata'])

        except Exception as e:
            print(f"Error storing embeddings: {e}")

    def index_existing_messages(self, chat_session_id: Optional[int] = None):
        """
        Index existing messages that don't have embeddings yet.
        Useful for migrating existing chats to RAG.
        """
        query = ChatMessage.objects.all()

        if chat_session_id:
            query = query.filter(chat_session_id=chat_session_id)

        messages = query.exclude(
            metadata__embedding_stored=True
        ).order_by('created_at')

        if not messages.exists():
            print("No messages to index")
            return

        print(f"Indexing {messages.count()} messages...")

        batch_size = 50
        messages_list = list(messages)

        for i in range(0, len(messages_list), batch_size):
            batch = messages_list[i:i + batch_size]
            texts = [msg.message_text for msg in batch]
            embeddings = self.embedding_service.generate_batch_embeddings(texts)

            for msg, embedding in zip(batch, embeddings):
                try:
                    self.vector_store.add_message(
                        message_id=msg.id,
                        chat_session_id=msg.chat_session_id,
                        text=msg.message_text,
                        embedding=embedding,
                        sender='user' if msg.sender == ChatMessage.Sender.USER else 'gemini',
                        timestamp=msg.created_at.isoformat(),
                        trip_id=msg.chat_session.trip_id if msg.chat_session.trip else None
                    )
                    msg.metadata['embedding_stored'] = True
                    msg.save(update_fields=['metadata'])
                except Exception as e:
                    print(f"Error indexing message {msg.id}: {e}")

            print(f"Indexed {min(i + batch_size, len(messages_list))} / {len(messages_list)} messages")

        print("Indexing complete!")

    def search_chat_history(
        self,
        chat_session_id: int,
        query: str,
        top_k: int = 5
    ) -> list:
        """Semantic search within a chat's history."""
        query_embedding = self.embedding_service.generate_embedding(query)

        results = self.vector_store.search_similar(
            query_embedding=query_embedding,
            top_k=top_k,
            chat_session_id=chat_session_id
        )

        return [
            {
                'message_id': meta['message_id'],
                'text': meta['text'],
                'sender': meta['sender'],
                'timestamp': meta['timestamp'],
                'similarity': similarity
            }
            for meta, similarity in results
        ]

    def _classify_modification_intent(
        self,
        user_message: str,
        current_trip_days: Optional[int] = None
    ) -> Optional[str]:
        """
        First-pass deterministic classifier for itinerary modifications using Gemini.
        Returns one of the intent labels or None when not a modification.
        """
        try:
            context_line = (
                f"Current trip duration: {current_trip_days} days." if current_trip_days else ""
            )
            prompt = f"""You classify itinerary modification intents.
{context_line}
Message: "{user_message}"

Valid intents:
- add_place
- remove_place
- add_days
- remove_days
- change_location
- modify_activity
- general (mod request but vague)
- none (not a modification)

Guidelines:
- reduce/shorten/make it X days -> remove_days (compare to current days when provided)
- extend/add X days -> add_days
- switch/change destination -> change_location
- add <place/activity> -> add_place
- remove/delete/cancel <place/activity> -> remove_place
- change timing/order/details of an activity -> modify_activity
- if no clear modification intent -> none

Respond with exactly one intent label.
"""

            response = self.gemini_service.model.generate_content(prompt)
            intent = response.text.strip().lower()
            if '\n' in intent:
                intent = intent.split('\n')[0].strip()

            valid_intents = [
                'add_place', 'remove_place', 'add_days', 'remove_days',
                'change_location', 'modify_activity', 'general', 'none'
            ]

            if intent in valid_intents:
                return None if intent == 'none' else intent

            for valid in valid_intents:
                if valid in intent:
                    return None if valid == 'none' else valid

            return None
        except Exception as e:
            print(f"❌ Error in primary intent classifier: {e}")
            return None

    def _detect_modification_intent(self, user_message: str, current_trip_days: Optional[int] = None) -> Optional[str]:
        """
        Use LLM with rule-based guardrails to detect itinerary modification intents.
        Returns one of: add_place, remove_place, add_days, remove_days, change_location, modify_activity, general, or None.
        """
        message_lower = user_message.lower()

        # --- Highest-priority: destination change phrasing ---
        try:
            if re.search(r'(change|switch|modify|redo|update|make|turn|move)\s+(the\s+)?(entire|whole)?\s*trip\s*(plan\s*)?(to|for)\s+[^.?!]+', message_lower):
                return 'change_location'
            if re.search(r'(change|switch|go|move)\s+to\s+[a-z]', message_lower) and 'destination' in message_lower:
                return 'change_location'
            if re.search(r'(new\s+destination|switch\s+destination)', message_lower):
                return 'change_location'
        except Exception:
            pass

        # --- Fast rule-based heuristics for day changes ---
        try:
            number_match = re.search(
                r'(make it|change (the )?itinerary to|set (it )?to|cut (it )?to|reduce (it )?to|make this|shorten (it )?to)\s*(a\s*)?(\d{1,3})\s*(day|days)',
                message_lower
            )
            if number_match:
                target_days = int(number_match.group(7))
                if current_trip_days:
                    if target_days < current_trip_days:
                        return 'remove_days'
                    if target_days > current_trip_days:
                        return 'add_days'
                if 'reduce' in message_lower or 'cut' in message_lower or 'shorten' in message_lower:
                    return 'remove_days'
                if 'make it' in message_lower or 'set' in message_lower or 'change' in message_lower:
                    return 'remove_days'

            if re.search(r'remove (the )?last \d+ days', message_lower):
                return 'remove_days'
            if re.search(r'(shorten|reduce).*\btrip\b', message_lower):
                return 'remove_days'
            if re.search(r'add .*days|extend|longer trip', message_lower):
                return 'add_days'

            if re.search(r'(change|switch|go) to .* instead|change destination|switch destination|new destination', message_lower):
                return 'change_location'
        except Exception:
            pass

        try:
            context = ""
            if current_trip_days:
                context = f"\nCurrent trip duration: {current_trip_days} days"

            classification_prompt = f"""Classify this user message into ONE intent:{context}

User message: "{user_message}"

Intents:
- add_place
- remove_place
- add_days
- remove_days
- change_location
- modify_activity
- general (mod request but unspecified)
- none (not a modification)

Examples:
User: "remove last 3 days" -> remove_days
User: "make it 5 days" -> remove_days
User: "add 2 more days" -> add_days
User: "change the itinerary to 4 days" -> remove_days
User: "switch destination to Rome" -> change_location
User: "change the whole trip to New York" -> change_location
User: "modify the trip to Paris" -> change_location
User: "add Louvre on day 2" -> add_place
User: "delete the museum visit" -> remove_place
User: "move dinner to evening" -> modify_activity
User: "what's the weather" -> none

Rules:
- If message is primarily about reducing days -> remove_days
- If adding/extend days -> add_days
- If switching city/country -> change_location
- If adding a place/activity -> add_place
- If removing a place/activity -> remove_place
- If changing timing/order of an activity -> modify_activity
- If no clear modification -> none

Priority:
- If the user wants the trip in a different city/location, pick change_location even if no dates/days are mentioned.
- Only pick remove_days/add_days when the request clearly talks about trip length.

Reply with ONLY one of: add_place, remove_place, add_days, remove_days, change_location, modify_activity, general, none
"""

            response = self.gemini_service.model.generate_content(classification_prompt)
            intent = response.text.strip().lower()

            if '\n' in intent:
                intent = intent.split('\n')[0].strip()

            valid_intents = [
                'add_place', 'remove_place', 'add_days', 'remove_days',
                'change_location', 'modify_activity', 'general', 'none'
            ]
            if intent in valid_intents:
                if intent == 'none':
                    return None
                return intent
            for valid in valid_intents:
                if valid in intent:
                    if valid == 'none':
                        return None
                    return valid
            return None

        except Exception as e:
            print(f"❌ Error in AI intent detection: {e}")
            return None

    def _handle_itinerary_modification(
        self,
        chat_session: ChatSession,
        user_message: str,
        modification_type: str
    ) -> Dict[str, Any]:
        """
        Handle itinerary modification requests.
        """
        trip = chat_session.trip

        try:
            modified_itinerary = self.gemini_service.modify_itinerary(
                current_itinerary=trip.itinerary,
                modification_request=user_message,
                modification_type=modification_type
            )

            trip.itinerary = modified_itinerary

            if 'trip_overview' in modified_itinerary:
                overview = modified_itinerary['trip_overview']
                if 'duration_days' in overview:
                    trip.number_of_days = overview['duration_days']
                if 'destination' in overview and overview['destination']:
                    new_destination = overview['destination']
                    if new_destination != trip.location:
                        trip.location = new_destination
                        trip.initial_location_query = new_destination
                        trip.name = f"Trip to {new_destination}"
                        # Update chat session title as well
                        chat_session.title = f"Trip to {new_destination}"
                        chat_session.save(update_fields=['title'])

            trip.save()

            if modification_type == 'change_location':
                assistant_text = (
                    f"I've updated your itinerary to {modified_itinerary['trip_overview']['destination']}! "
                    f"This is a complete new itinerary with fresh activities, accommodations, and recommendations "
                    f"for your {modified_itinerary['trip_overview']['duration_days']}-day trip."
                )
            elif modification_type == 'remove_days':
                assistant_text = (
                    f"I've reduced your trip to {modified_itinerary['trip_overview']['duration_days']} days. "
                    f"The itinerary has been updated with the remaining days."
                )
            elif modification_type == 'add_days':
                assistant_text = (
                    f"I've extended your trip to {modified_itinerary['trip_overview']['duration_days']} days. "
                    f"New activities have been added!"
                )
            else:
                assistant_text = "I've updated your itinerary based on your request. The changes have been applied!"

            with transaction.atomic():
                user_message_obj = ChatMessage.objects.create(
                    chat_session=chat_session,
                    sender=ChatMessage.Sender.USER,
                    message_text=user_message,
                    metadata={'modification_type': modification_type}
                )

                assistant_message_obj = ChatMessage.objects.create(
                    chat_session=chat_session,
                    sender=ChatMessage.Sender.GEMINI,
                    message_text=assistant_text,
                    metadata={
                        'source': 'itinerary_modification',
                        'content_type': 'itinerary',
                        'structured': True,
                        'itinerary': modified_itinerary,
                        'modification_type': modification_type,
                        'structured_content': {
                            'type': 'itinerary',
                            'itinerary': modified_itinerary
                        }
                    }
                )

                self._store_message_embeddings(user_message_obj, assistant_message_obj)

            print(f"✓ Itinerary modified successfully: {modification_type}")

            return {
                'user_message_obj': user_message_obj,
                'assistant_message_obj': assistant_message_obj,
                'context_used': {'modification_applied': True}
            }

        except Exception as e:
            print(f"✗ Error modifying itinerary: {e}")

            with transaction.atomic():
                user_message_obj = ChatMessage.objects.create(
                    chat_session=chat_session,
                    sender=ChatMessage.Sender.USER,
                    message_text=user_message
                )

                assistant_text = (
                    "I understand you want to modify the itinerary, but I encountered an error. "
                    "Could you please rephrase your request or be more specific about what you'd like to change?"
                )
                assistant_message_obj = ChatMessage.objects.create(
                    chat_session=chat_session,
                    sender=ChatMessage.Sender.GEMINI,
                    message_text=assistant_text,
                    metadata={
                        'source': 'modification_error',
                        'content_type': 'plain',
                        'error': str(e)
                    }
                )

            return {
                'user_message_obj': user_message_obj,
                'assistant_message_obj': assistant_message_obj,
                'context_used': {'modification_error': str(e)}
            }


# Singleton instance
_rag_service = None


def get_rag_service() -> RAGService:
    """Get or create the singleton RAG service instance."""
    global _rag_service
    if _rag_service is None:
        _rag_service = RAGService()
    return _rag_service
