from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404
from django.db import transaction

from .models import Trip
from .serializers import (
    TripSerializer,
    TripListSerializer,
    CreateTripFromLocationSerializer,
    ModifyItinerarySerializer,
)
from chats.models import ChatSession, ChatMessage
from chats.serializers import ChatSessionSerializer
from .gemini_service import GeminiService


class CreateTripFromLocationView(APIView):
    """Create a trip from a user-provided location without external AI calls"""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Validate input
        serializer = CreateTripFromLocationSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        location_data = serializer.validated_data['location']
        destinations = serializer.validated_data.get('destinations', [])
        starting_from = serializer.validated_data.get('starting_from')
        start_date = serializer.validated_data.get('start_date')
        end_date = serializer.validated_data.get('end_date')
        number_of_days = serializer.validated_data.get('number_of_days')

        # Location is now a simple string
        location_label = location_data
        
        # If destinations are provided, use them; otherwise use the primary location
        all_destinations = [location_label] + destinations if destinations else [location_label]
        
        # Create trip name from all destinations if multiple
        if destinations and len(destinations) > 0:
            destinations_str = ", ".join(all_destinations[:2])
            if len(all_destinations) > 2:
                destinations_str += f" and {len(all_destinations) - 2} more"
            trip_name = serializer.validated_data.get('trip_name') or f"Trip to {destinations_str}"
        else:
            trip_name = serializer.validated_data.get('trip_name') or (
                f"Trip to {location_label}" if location_label else "Trip"
            )
        initial_query = ", ".join(all_destinations) if len(all_destinations) > 1 else (location_label or "Trip")
        
        # Create trip and generate itinerary with Gemini
        with transaction.atomic():
            trip = Trip.objects.create(
                user=request.user,
                name=trip_name,
                initial_location_query=initial_query,
                start_date=start_date,
                end_date=end_date,
                number_of_days=number_of_days,
                location=location_data,
                starting_from=starting_from,
            )

            session_title = f"{trip_name}"
            chat_session = ChatSession.objects.create(
                user=request.user,
                trip=trip,
                title=session_title,
            )

            # Generate itinerary using Gemini with trip details
            itinerary_generated = False
            try:
                gemini = GeminiService()
                # Pass additional destinations if provided
                additional_destinations = destinations if destinations else None
                itinerary_json = gemini.generate_itinerary(
                    destination=location_label or initial_query,
                    starting_from=starting_from,  # Pass starting_from to Gemini
                    start_date=start_date.isoformat() if start_date else None,
                    number_of_days=trip.number_of_days,  # Use the calculated value from model
                    additional_destinations=additional_destinations
                )
                
                # Save the structured itinerary in the trip model
                trip.itinerary = itinerary_json
                trip.save(update_fields=['itinerary'])
                itinerary_generated = True
                
                # Send JSON directly to frontend
                assistant_text = ""  # Empty text, frontend will use the structured data
                assistant_metadata = {
                    "source": "gemini",
                    "content_type": "itinerary",
                    "structured": True,
                    "itinerary": itinerary_json  # Include full JSON in metadata
                }
            except Exception as e:
                # Fallback if Gemini fails
                print(f"Gemini error: {str(e)}")  # Debug log
                assistant_text = (
                    f"I've created your trip to **{location_label or initial_query}**"
                )
                if trip.number_of_days:
                    assistant_text += f" for {trip.number_of_days} days"
                if start_date:
                    assistant_text += f" starting {start_date.isoformat()}"
                assistant_text += ". Tell me your interests, budget, and must-see spots to refine this itinerary."
                
                assistant_metadata = {
                    "source": "assistant",
                    "content_type": "plain",
                    "error": str(e),
                    "itinerary_generated": False
                }

            ChatMessage.objects.create(
                chat_session=chat_session,
                sender=ChatMessage.Sender.GEMINI,
                message_text=assistant_text,
                metadata=assistant_metadata,
            )

        response_data = {
            "trip": TripSerializer(trip).data,
            "chat_session": ChatSessionSerializer(chat_session).data,
        }
        return Response(response_data, status=status.HTTP_201_CREATED)


class TripListCreateView(APIView):
    """List all trips or create a new trip for the authenticated user"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        trips = Trip.objects.filter(user=request.user)
        serializer = TripListSerializer(trips, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = TripSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(user=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TripDetailView(APIView):
    """Retrieve, update or delete a specific trip"""
    permission_classes = [IsAuthenticated]

    def get_object(self, request, trip_id):
        return get_object_or_404(Trip, id=trip_id, user=request.user)

    def get(self, request, trip_id):
        trip = self.get_object(request, trip_id)
        serializer = TripSerializer(trip)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request, trip_id):
        trip = self.get_object(request, trip_id)
        serializer = TripSerializer(trip, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, trip_id):
        trip = self.get_object(request, trip_id)
        trip.delete()
        return Response({"message": "Trip deleted successfully"}, status=status.HTTP_204_NO_CONTENT)


class ModifyItineraryView(APIView):
    """Modify an existing trip's itinerary"""
    permission_classes = [IsAuthenticated]

    def patch(self, request, trip_id):
        """
        Modify the itinerary of an existing trip.
        
        Request body:
        {
            "modification_request": "Add a visit to the Louvre museum on day 2",
            "modification_type": "add_place"  // optional, defaults to "general"
        }
        """
        # Get the trip
        trip = get_object_or_404(Trip, id=trip_id, user=request.user)
        
        # Validate request
        serializer = ModifyItinerarySerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        modification_request = serializer.validated_data['modification_request']
        modification_type = serializer.validated_data.get('modification_type', 'general')
        
        # Check if trip has an itinerary to modify
        if not trip.itinerary or not isinstance(trip.itinerary, dict):
            return Response(
                {"error": "This trip does not have an itinerary to modify. Please generate one first."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Modify the itinerary using Gemini
        try:
            gemini = GeminiService()
            modified_itinerary = gemini.modify_itinerary(
                current_itinerary=trip.itinerary,
                modification_request=modification_request,
                modification_type=modification_type
            )
            
            # Update the trip with modified itinerary
            trip.itinerary = modified_itinerary
            
            # Update trip metadata if structure changed
            if 'trip_overview' in modified_itinerary:
                overview = modified_itinerary['trip_overview']
                if 'duration_days' in overview:
                    trip.number_of_days = overview['duration_days']
                if 'start_date' in overview and overview['start_date']:
                    from datetime import datetime
                    try:
                        trip.start_date = datetime.strptime(overview['start_date'], '%Y-%m-%d').date()
                    except:
                        pass
            
            trip.save()
            
            # Also create a chat message if there's an associated chat session
            if hasattr(trip, 'chat_sessions') and trip.chat_sessions.exists():
                latest_session = trip.chat_sessions.order_by('-updated_at').first()
                if latest_session:
                    from chats.models import ChatMessage
                    
                    # Save user's modification request
                    ChatMessage.objects.create(
                        chat_session=latest_session,
                        sender=ChatMessage.Sender.USER,
                        message_text=modification_request,
                        metadata={'modification_type': modification_type}
                    )
                    
                    # Save assistant's confirmation
                    ChatMessage.objects.create(
                        chat_session=latest_session,
                        sender=ChatMessage.Sender.GEMINI,
                        message_text="I've updated your itinerary based on your request.",
                        metadata={
                            'source': 'itinerary_modification',
                            'content_type': 'itinerary',
                            'structured': True,
                            'itinerary': modified_itinerary,
                            'modification_type': modification_type
                        }
                    )
            
            return Response(
                {
                    "message": "Itinerary modified successfully",
                    "trip": TripSerializer(trip).data
                },
                status=status.HTTP_200_OK
            )
            
        except Exception as e:
            return Response(
                {"error": f"Failed to modify itinerary: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
