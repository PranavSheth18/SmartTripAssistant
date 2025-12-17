from django.contrib import admin
from .models import Trip


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'user', 'start_date', 'end_date', 'created_at', 'updated_at']
    list_filter = ['start_date', 'end_date', 'created_at', 'updated_at']
    search_fields = ['name', 'initial_location_query', 'user__username']
    date_hierarchy = 'created_at'
    readonly_fields = ['created_at', 'updated_at']
