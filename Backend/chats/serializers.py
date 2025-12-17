from rest_framework import serializers
from .models import ChatSession, ChatMessage


class ChatMessageSerializer(serializers.ModelSerializer):
    structured_content = serializers.SerializerMethodField()
    
    class Meta:
        model = ChatMessage
        fields = ['id', 'sender', 'message_text', 'metadata', 'structured_content', 'created_at']
        read_only_fields = ['id', 'created_at']
    
    def get_structured_content(self, obj):
        """Extract structured content from metadata if available"""
        if obj.metadata and 'structured_content' in obj.metadata:
            return obj.metadata['structured_content']
        return None


class ChatSessionSerializer(serializers.ModelSerializer):
    messages = ChatMessageSerializer(many=True, read_only=True)
    
    class Meta:
        model = ChatSession
        fields = [
            'id', 'trip', 'title', 'created_at', 'last_activity_at', 'messages'
        ]
        read_only_fields = ['id', 'created_at', 'last_activity_at']


class ChatSessionListSerializer(serializers.ModelSerializer):
    """Lighter serializer for listing chat sessions without messages"""
    messages_count = serializers.IntegerField(source='messages.count', read_only=True)
    
    class Meta:
        model = ChatSession
        fields = [
            'id', 'trip', 'title', 'created_at', 'last_activity_at', 'messages_count'
        ]
        read_only_fields = ['id', 'created_at', 'last_activity_at']


class SendMessageSerializer(serializers.Serializer):
    """Serializer for sending a message"""
    message = serializers.CharField(required=True, max_length=10000)
