from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404

from .models import ChatSession, ChatMessage
from .serializers import (
    ChatSessionSerializer, ChatSessionListSerializer,
    ChatMessageSerializer, SendMessageSerializer
)
from .rag_service import get_rag_service
from trips.serializers import TripSerializer


class ChatSessionListCreateView(APIView):
    """List all chat sessions or create a new chat session"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sessions = ChatSession.objects.filter(user=request.user)
        serializer = ChatSessionListSerializer(sessions, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = ChatSessionSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChatSessionDetailView(APIView):
    """Retrieve, update or delete a specific chat session"""
    permission_classes = [IsAuthenticated]

    def get_object(self, request, session_id):
        return get_object_or_404(ChatSession, id=session_id, user=request.user)

    def get(self, request, session_id):
        session = self.get_object(request, session_id)
        serializer = ChatSessionSerializer(session)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, session_id):
        session = self.get_object(request, session_id)
        serializer = ChatSessionSerializer(session, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, session_id):
        session = self.get_object(request, session_id)
        session.delete()
        return Response({"message": "Chat session deleted successfully"}, status=status.HTTP_204_NO_CONTENT)


class ChatMessageView(APIView):
    """Send a message; AI responses are currently disabled"""
    permission_classes = [IsAuthenticated]

    def get_session(self, request, session_id):
        return get_object_or_404(ChatSession, id=session_id, user=request.user)

    def get(self, request, session_id):
        """Return the full message history for a session in {role, content, structured_content} format for the UI"""
        session = self.get_session(request, session_id)
        messages = session.messages.all().order_by("created_at", "id")
        payload = []
        for m in messages:
            role = "user" if m.sender == ChatMessage.Sender.USER else "ai"
            msg_data = {
                "role": role,
                "content": m.message_text
            }
            # Include structured content if available
            if m.metadata and 'structured_content' in m.metadata:
                msg_data["structured_content"] = m.metadata['structured_content']
            payload.append(msg_data)
        return Response(payload, status=status.HTTP_200_OK)

    def post(self, request, session_id):
        session = self.get_session(request, session_id)

        # Validate incoming message
        request_serializer = SendMessageSerializer(data=request.data)
        if not request_serializer.is_valid():
            return Response(request_serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        user_message = request_serializer.validated_data["message"]

        # Use RAG service for context-aware response
        try:
            rag_service = get_rag_service()
            result = rag_service.chat_with_context(
                chat_session=session,
                user_message=user_message
            )
            
            # Prepare response
            response_data = {
                "user_message": ChatMessageSerializer(result['user_message_obj']).data,
                "assistant_message": ChatMessageSerializer(result['assistant_message_obj']).data,
            }
            
            # If this was a modification that updated the trip, include updated trip data
            if result.get('context_used', {}).get('modification_applied'):
                session.refresh_from_db()  # Refresh to get latest data
                if session.trip:
                    session.trip.refresh_from_db()  # Refresh trip data
                    response_data['trip'] = TripSerializer(session.trip).data
            
            return Response(response_data, status=status.HTTP_201_CREATED)
        except Exception as e:
            # Fallback to simple response if RAG fails
            print(f"RAG service error: {e}")
            
            # Save user message
            user_chat = ChatMessage.objects.create(
                chat_session=session,
                sender=ChatMessage.Sender.USER,
                message_text=user_message,
            )
            
            # Simple fallback response
            assistant_text = (
                "I'm here to help with your travel planning! "
                "Please share your destination, dates, or any specific questions about your trip."
            )
            assistant_chat = ChatMessage.objects.create(
                chat_session=session,
                sender=ChatMessage.Sender.GEMINI,
                message_text=assistant_text,
                metadata={
                    "source": "fallback",
                    "content_type": "plain",
                },
            )

            return Response(
                {
                    "user_message": ChatMessageSerializer(user_chat).data,
                    "assistant_message": ChatMessageSerializer(assistant_chat).data,
                },
                status=status.HTTP_201_CREATED,
            )
