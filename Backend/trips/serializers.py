from rest_framework import serializers
from .models import Trip


class TripSerializer(serializers.ModelSerializer):
    class Meta:
        model = Trip
        fields = [
            'id',
            'name',
            'initial_location_query',
            'start_date',
            'end_date',
            'number_of_days',
            'location',
            'starting_from',
            'itinerary',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {
            'initial_location_query': {'required': False, 'allow_blank': True},
            'starting_from': {'required': False, 'allow_blank': True, 'allow_null': True},
        }

    def validate(self, attrs):
        start = attrs.get('start_date')
        end = attrs.get('end_date')
        if start and end and end < start:
            raise serializers.ValidationError('end_date cannot be earlier than start_date')
        return attrs

    @staticmethod
    def _derive_location_label(location_payload):
        if isinstance(location_payload, dict):
            return (
                location_payload.get('name')
                or location_payload.get('display_name')
                or location_payload.get('formatted_address')
                or location_payload.get('description')
                or location_payload.get('label')
            )
        if location_payload:
            return str(location_payload)
        return None

    def create(self, validated_data):
        if not validated_data.get('initial_location_query'):
            label = self._derive_location_label(validated_data.get('location'))
            validated_data['initial_location_query'] = label or ''
        return super().create(validated_data)


class TripListSerializer(serializers.ModelSerializer):
    """Lighter serializer for listing trips"""

    class Meta:
        model = Trip
        fields = [
            'id',
            'name',
            'initial_location_query',
            'start_date',
            'end_date',
            'number_of_days',
            'location',
            'itinerary',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class CreateTripFromLocationSerializer(serializers.Serializer):
    """Serializer for creating a trip directly from a user-provided location"""

    location = serializers.CharField(max_length=500)
    destinations = serializers.ListField(
        child=serializers.CharField(max_length=500),
        required=False,
        allow_empty=False
    )
    trip_name = serializers.CharField(required=False, max_length=120, allow_blank=True)
    starting_from = serializers.CharField(required=False, max_length=255, allow_blank=True, allow_null=True)
    start_date = serializers.DateField(required=False, allow_null=True)
    end_date = serializers.DateField(required=False, allow_null=True)
    number_of_days = serializers.IntegerField(required=False, allow_null=True, min_value=1)

    def validate(self, attrs):
        start = attrs.get('start_date')
        end = attrs.get('end_date')
        number_of_days = attrs.get('number_of_days')
        
        # Validate: either both dates OR number_of_days must be provided
        if (not start or not end) and not number_of_days:
            raise serializers.ValidationError(
                'Either provide both start_date and end_date, or provide number_of_days'
            )
        
        if start and end and end < start:
            raise serializers.ValidationError('end_date cannot be earlier than start_date')
        return attrs


class ModifyItinerarySerializer(serializers.Serializer):
    """Serializer for modifying an existing trip itinerary"""
    
    MODIFICATION_TYPES = [
        ('add_place', 'Add a place/activity'),
        ('remove_place', 'Remove a place/activity'),
        ('add_days', 'Add more days to the trip'),
        ('remove_days', 'Reduce the number of days'),
        ('change_location', 'Change the destination location'),
        ('modify_activity', 'Modify an existing activity'),
        ('general', 'General modification'),
    ]
    
    modification_request = serializers.CharField(
        required=True,
        help_text="Natural language description of the modification (e.g., 'Add a visit to the Eiffel Tower on day 2')"
    )
    modification_type = serializers.ChoiceField(
        choices=MODIFICATION_TYPES,
        default='general',
        help_text="Type of modification being requested"
    )
    
    def validate_modification_request(self, value):
        """Ensure modification request is not empty"""
        if not value or not value.strip():
            raise serializers.ValidationError("Modification request cannot be empty")
        return value.strip()
