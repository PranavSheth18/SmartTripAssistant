from django.conf import settings
from django.db import models
from datetime import datetime, date


class Trip(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="trips",
        db_index=True,
    )
    name = models.CharField(max_length=120)
    initial_location_query = models.TextField()
    # User-provided travel window
    start_date = models.DateField(blank=True, null=True)
    end_date = models.DateField(blank=True, null=True)
    # Number of days for the trip
    number_of_days = models.IntegerField(blank=True, null=True)
    # Location as simple text string
    location = models.TextField(blank=True)
    # Starting/departure location
    starting_from = models.CharField(max_length=255, blank=True, null=True)
    # Store generated itinerary from Gemini
    itinerary = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=["user", "-updated_at"], name="trip_user_updated_idx"),
        ]
        ordering = ["-updated_at"]

    def __str__(self):
        return f"{self.name} (#{self.pk})"
    
    def save(self, *args, **kwargs):
        """Auto-calculate number_of_days if not explicitly set and dates are provided"""
        if not self.number_of_days and self.start_date and self.end_date:
            self.number_of_days = (self.end_date - self.start_date).days + 1
        super().save(*args, **kwargs)
