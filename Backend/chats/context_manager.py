"""Context management for semantic compression and retrieval."""

import tiktoken
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime
from .models import ChatMessage, ChatSession
from .embedding_service import get_embedding_service
from .vector_store import get_vector_store


class ContextManager:
    """Manages context retrieval and compression for RAG."""
    
    def __init__(self, max_context_tokens: int = 2000):
        """
        Initialize context manager.
        
        Args:
            max_context_tokens: Maximum tokens to use for context
        """
        self.max_context_tokens = max_context_tokens
        self.embedding_service = get_embedding_service()
        self.vector_store = get_vector_store()
        
        # Initialize tiktoken for token counting
        try:
            self.tokenizer = tiktoken.encoding_for_model("gpt-4")
        except:
            self.tokenizer = tiktoken.get_encoding("cl100k_base")
    
    def count_tokens(self, text: str) -> int:
        """Count tokens in text."""
        if not text:
            return 0
        return len(self.tokenizer.encode(text))
    
    def get_relevant_context(
        self,
        chat_session_id: int,
        user_query: str,
        trip_data: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Get relevant context for a user query with semantic compression.
        
        Args:
            chat_session_id: ID of the current chat session
            user_query: Current user message
            trip_data: Optional trip itinerary data if chat is linked to trip
            
        Returns:
            Dict containing:
                - recent_messages: List of recent message dicts
                - semantic_matches: List of semantically similar messages
                - trip_summary: Compressed trip information
                - total_tokens: Estimated token count
        """
        context = {
            'recent_messages': [],
            'semantic_matches': [],
            'trip_summary': None,
            'total_tokens': 0
        }
        
        # 1. Get recent messages (always include last 5)
        recent_messages = self._get_recent_messages(chat_session_id, limit=5)
        recent_ids = {msg['message_id'] for msg in recent_messages}
        
        # 2. Generate embedding for user query
        query_embedding = self.embedding_service.generate_embedding(user_query)
        
        # 3. Semantic search for relevant past messages
        semantic_matches = self.vector_store.search_similar(
            query_embedding=query_embedding,
            top_k=3,
            chat_session_id=chat_session_id,
            exclude_message_ids=list(recent_ids)
        )
        
        # 4. Build context with token budget
        token_budget = self.max_context_tokens
        
        # Priority 1: Trip summary (if available)
        if trip_data:
            trip_summary = self._compress_trip_data(trip_data, max_tokens=200)
            trip_tokens = self.count_tokens(trip_summary)
            if trip_tokens <= token_budget:
                context['trip_summary'] = trip_summary
                context['total_tokens'] += trip_tokens
                token_budget -= trip_tokens
        
        # Priority 2: Recent messages (keep at least 3)
        recent_text_tokens = []
        for msg in recent_messages[:3]:  # Always include at least 3
            text = self._format_message(msg)
            tokens = self.count_tokens(text)
            recent_text_tokens.append((msg, text, tokens))
        
        # Add as many recent messages as fit
        for msg, text, tokens in recent_text_tokens:
            if tokens <= token_budget or len(context['recent_messages']) < 3:
                context['recent_messages'].append(msg)
                context['total_tokens'] += tokens
                token_budget -= tokens
        
        # Try to add remaining recent messages
        for msg in recent_messages[3:]:
            text = self._format_message(msg)
            tokens = self.count_tokens(text)
            if tokens <= token_budget:
                context['recent_messages'].append(msg)
                context['total_tokens'] += tokens
                token_budget -= tokens
        
        # Priority 3: Semantic matches
        for metadata, similarity in semantic_matches:
            if similarity < 0.7:  # Only include high-quality matches
                continue
            
            msg_dict = {
                'message_id': metadata['message_id'],
                'text': metadata['text'],
                'sender': metadata['sender'],
                'similarity': similarity
            }
            
            text = self._format_message(msg_dict, include_similarity=True)
            tokens = self.count_tokens(text)
            
            if tokens <= token_budget:
                context['semantic_matches'].append(msg_dict)
                context['total_tokens'] += tokens
                token_budget -= tokens
            
            if len(context['semantic_matches']) >= 2:
                break
        
        return context
    
    def _get_recent_messages(self, chat_session_id: int, limit: int = 5) -> List[Dict[str, Any]]:
        """Get most recent messages from a chat session."""
        messages = ChatMessage.objects.filter(
            chat_session_id=chat_session_id
        ).order_by('-created_at')[:limit]
        
        # Reverse to get chronological order
        messages = list(reversed(messages))
        
        return [
            {
                'message_id': msg.id,
                'text': msg.message_text,
                'sender': msg.sender,
                'timestamp': msg.created_at.isoformat()
            }
            for msg in messages
        ]
    
    def _format_message(self, msg: Dict[str, Any], include_similarity: bool = False) -> str:
        """Format a message for inclusion in context."""
        role = "User" if msg['sender'] == ChatMessage.Sender.USER else "Assistant"
        text = f"{role}: {msg['text']}"
        
        if include_similarity and 'similarity' in msg:
            text += f" [relevance: {msg['similarity']:.2f}]"
        
        return text
    
    def _compress_trip_data(self, trip_data: Dict[str, Any], max_tokens: int = 200) -> str:
        """Compress trip itinerary data into a summary."""
        try:
            summary_parts = []
            
            # Trip overview
            if 'trip_overview' in trip_data:
                overview = trip_data['trip_overview']
                summary_parts.append(
                    f"Trip to {overview.get('destination', 'Unknown')} "
                    f"for {overview.get('duration_days', '?')} days"
                )
            
            # Key locations
            if 'key_locations' in trip_data and trip_data['key_locations']:
                locations = [loc['name'] for loc in trip_data['key_locations'][:5]]
                summary_parts.append(f"Visiting: {', '.join(locations)}")
            
            # Daily activities count
            if 'daily_itinerary' in trip_data:
                day_count = len(trip_data['daily_itinerary'])
                summary_parts.append(f"{day_count} days planned")
            
            # Budget estimate
            if 'budget_estimate' in trip_data and 'total' in trip_data['budget_estimate']:
                budget = trip_data['budget_estimate']['total']
                summary_parts.append(f"Budget: {budget}")
            
            summary = ". ".join(summary_parts) + "."
            
            # Truncate if too long
            tokens = self.count_tokens(summary)
            if tokens > max_tokens:
                # Simple truncation
                words = summary.split()
                while len(words) > 10 and self.count_tokens(" ".join(words)) > max_tokens:
                    words.pop()
                summary = " ".join(words) + "..."
            
            return summary
            
        except Exception as e:
            print(f"Error compressing trip data: {e}")
            return "Trip itinerary available."
    
    def build_context_prompt(self, context: Dict[str, Any], user_query: str) -> str:
        """
        Build a formatted prompt with context for the LLM.
        
        Args:
            context: Context dict from get_relevant_context()
            user_query: Current user message
            
        Returns:
            Formatted prompt string
        """
        prompt_parts = []
        
        # Add trip context if available
        if context.get('trip_summary'):
            prompt_parts.append(f"[TRIP CONTEXT]\n{context['trip_summary']}\n")
        
        # Add recent conversation
        if context.get('recent_messages'):
            prompt_parts.append("[RECENT CONVERSATION]")
            for msg in context['recent_messages']:
                prompt_parts.append(self._format_message(msg))
            prompt_parts.append("")
        
        # Add semantic matches
        if context.get('semantic_matches'):
            prompt_parts.append("[RELEVANT PAST DISCUSSIONS]")
            for msg in context['semantic_matches']:
                prompt_parts.append(self._format_message(msg, include_similarity=False))
            prompt_parts.append("")
        
        # Add current query
        prompt_parts.append(f"[CURRENT QUERY]\nUser: {user_query}\n")
        
        # Add instructions
        prompt_parts.append(
            "[INSTRUCTIONS]\n"
            "You are a specialized travel planning assistant. Your ONLY purpose is to help users plan, discuss, and modify their trips.\n\n"
            "STRICT DOMAIN RULES:\n"
            "✓ RESPOND to: travel planning, destinations, itineraries, accommodations, activities, transportation, "
            "food recommendations, budgets, packing tips, weather, local customs, visa requirements, travel safety, "
            "booking suggestions, route optimization, time management during trips, local attractions, cultural experiences\n\n"
            "✗ REJECT: general knowledge questions, current events, politics, coding help, math problems, "
            "personal advice (non-travel), entertainment recommendations (unless location-specific), sports, "
            "health advice (except travel health), financial advice (except travel budgets), or ANY topic unrelated to travel\n\n"
            "If the user asks about non-travel topics:\n"
            "Politely respond: 'I'm a travel planning assistant and can only help with trip-related questions. "
            "Please ask me about destinations, itineraries, accommodations, activities, or anything related to your travel plans!'\n\n"
            "For travel-related queries:\n"
            "- Reference specific details from the trip itinerary or past conversation when applicable\n"
            "- Provide actionable recommendations and modifications\n"
            "- Be specific, helpful, and concise\n\n"
            "Format your response using markdown:\n"
            "- Use **bold** for emphasis\n"
            "- Use bullet points (- or *) for lists\n"
            "- Use ### for section headings\n"
            "- Use numbered lists (1. 2. 3.) for steps or rankings\n"
            "- Keep paragraphs concise and well-structured\n"
            "- Use line breaks between sections for readability"
        )
        
        return "\n".join(prompt_parts)
    
    def compress_old_messages(
        self,
        chat_session_id: int,
        keep_recent: int = 5
    ) -> Optional[str]:
        """
        Summarize old messages (for future enhancement).
        This would use Gemini to create a summary of messages beyond the recent window.
        
        Args:
            chat_session_id: Chat session to summarize
            keep_recent: Number of recent messages to keep unsummarized
            
        Returns:
            Summary text or None
        """
        # Placeholder for future implementation
        # Would call Gemini with old messages and ask for a summary
        pass


# Singleton instance
_context_manager = None


def get_context_manager() -> ContextManager:
    """Get or create the singleton context manager instance."""
    global _context_manager
    if _context_manager is None:
        _context_manager = ContextManager()
    return _context_manager
