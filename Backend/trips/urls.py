from django.urls import path
from .views import (
    CreateTripFromLocationView,
    TripListCreateView,
    TripDetailView,
    ModifyItineraryView,
)

urlpatterns = [
    # Create trip from location with AI recommendations
    path('create-from-location/', CreateTripFromLocationView.as_view(), name='create-trip-from-location'),
    
    # Trip endpoints
    path('', TripListCreateView.as_view(), name='trip-list-create'),
    path('<int:trip_id>/', TripDetailView.as_view(), name='trip-detail'),
    
    # Modify itinerary
    path('<int:trip_id>/modify-itinerary/', ModifyItineraryView.as_view(), name='modify-itinerary'),
]
