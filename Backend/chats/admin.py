from django.contrib import admin
from .models import ChatSession, ChatMessage


class ChatMessageInline(admin.TabularInline):
    model = ChatMessage
    extra = 0
    fields = ['sender', 'message_text', 'created_at']
    readonly_fields = ['created_at']


@admin.register(ChatSession)
class ChatSessionAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'user', 'trip', 'created_at', 'last_activity_at']
    list_filter = ['created_at', 'last_activity_at']
    search_fields = ['title', 'user__username', 'trip__name']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at', 'last_activity_at']
    inlines = [ChatMessageInline]


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    list_display = ['id', 'chat_session', 'sender', 'message_preview', 'created_at']
    list_filter = ['sender', 'created_at']
    search_fields = ['message_text', 'chat_session__title']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at']
    
    def message_preview(self, obj):
        return obj.message_text[:50] + '...' if len(obj.message_text) > 50 else obj.message_text
    message_preview.short_description = 'Message'
