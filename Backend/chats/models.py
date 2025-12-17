from django.conf import settings
from django.db import models
from trips.models import Trip


class ChatSession(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="chat_sessions",
        db_index=True,
    )
    # Optional link to a trip (NULL when a general chat)
    trip = models.ForeignKey(
        Trip,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="chat_sessions",
        db_index=True,
    )
    title = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    last_activity_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(
                fields=["user", "-last_activity_at"], name="chat_user_last_idx"
            ),
            models.Index(fields=["trip"], name="chat_trip_idx"),
        ]
        ordering = ["-last_activity_at"]

    def __str__(self):
        return f"{self.title or 'Chat'} (#{self.pk})"


class ChatMessage(models.Model):
    class Sender(models.TextChoices):
        USER = "user", "User"
        GEMINI = "gemini", "Gemini"

    chat_session = models.ForeignKey(
        ChatSession,
        on_delete=models.CASCADE,
        related_name="messages",
        db_index=True,
    )
    sender = models.CharField(max_length=10, choices=Sender.choices)
    message_text = models.TextField()
    # optional: store token counts, referenced location ids, etc.
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(
                fields=["chat_session", "created_at"], name="chatmsg_session_time_idx"
            ),
        ]
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"{self.get_sender_display()}: {self.message_text[:40]}"
