from django.urls import path
from .views import (
    ChatSessionListCreateView, ChatSessionDetailView, ChatMessageView
)

urlpatterns = [
    # Chat session endpoints
    path('', ChatSessionListCreateView.as_view(), name='chat-session-list-create'),
    path('<int:session_id>/', ChatSessionDetailView.as_view(), name='chat-session-detail'),
    
    # Message endpoint
    path('<int:session_id>/messages/', ChatMessageView.as_view(), name='chat-message'),
]
