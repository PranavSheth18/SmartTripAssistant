"""Gemini service for generating travel itineraries."""

import os
import json
import math
import google.generativeai as genai
from typing import Optional, Dict, Any, List


class GeminiService:
    def __init__(self):
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY environment variable is not set")
        genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel('gemini-2.5-flash')

    def generate_itinerary(
        self,
        destination: str,
        starting_from: Optional[str] = None,
        start_date: Optional[str] = None,
        number_of_days: Optional[int] = None,
        additional_destinations: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Generate a detailed travel itinerary based on trip parameters.
        
        Args:
            destination: The primary destination city/location
            starting_from: Departure city (optional)
            start_date: Trip start date in YYYY-MM-DD format (optional)
            number_of_days: Duration of the trip in days (optional)
            additional_destinations: List of additional destinations the user is interested in (optional)
        
        Returns:
            Generated itinerary as structured JSON dict
        """
        # Build the prompt with available information
        if additional_destinations and len(additional_destinations) > 0:
            all_destinations = [destination] + additional_destinations
            destinations_str = ", ".join(all_destinations[:-1]) + f", and {all_destinations[-1]}"
            prompt_parts = [f"I want to travel to {destinations_str}"]
            prompt_parts.append(f"with {destination} as the primary destination")
        else:
            prompt_parts = [f"I want to travel to {destination}"]
        
        if starting_from:
            prompt_parts.append(f"departing from {starting_from}")
        
        if start_date:
            prompt_parts.append(f"The travel time is {start_date}")
        
        if number_of_days:
            prompt_parts.append(f"for {number_of_days} days")
        
        prompt = ", ".join(prompt_parts) + ". Please help me design a detailed travel itinerary."
        
        # Add context about user preferences if multiple destinations provided
        if additional_destinations and len(additional_destinations) > 0:
            prompt += f"\n\nNote: The user is also interested in visiting {', '.join(additional_destinations)}. Please consider these preferences when designing the itinerary, even if the primary focus is on {destination}."
        
        prompt += f"""


You must respond ONLY with valid JSON in the following structure:
{{
  "trip_overview": {{
    "destination": "{destination}",
    "start_date": "YYYY-MM-DD",
    "duration_days": number,
    "summary": "brief trip description"
  }},
  "daily_itinerary": [
    {{
      "day": 1,
      "date": "YYYY-MM-DD",
      "title": "Day title",
      "activities": {{
        "morning": [
          {{
            "name": "Activity name",
            "description": "Activity description",
            "duration": "duration in hours",
            "rating": "rating out of 10",
            "cost_estimate": "cost range"
          }}
        ],
        "afternoon": [],
        "evening": []
      }}
    }}
  ],
  "accommodations": [
    {{
      "name": "Hotel name",
      "type": "hotel/hostel/etc",
      "location": "area",
      "price_range": "budget/mid/luxury",
      "rating": "rating out of 10"
    }}
  ],
  "food_recommendations": [
    {{
      "name": "Restaurant name",
      "cuisine": "type of cuisine",
      "specialty": "signature dish",
      "price_range": "$-$$$"
    }}
  ],
  "transportation": {{
    "to_destination": "transportation details",
    "local": "local transport options",
    "from_destination": "return transport details"
  }},
  "alternative_activities": [
    {{
      "name": "Activity name",
      "description": "brief description",
      "why_recommended": "reason"
    }}
  ],
  "travel_tips": [
    "tip 1",
    "tip 2",
    "tip 3"
  ],
  "budget_estimate": {{
    "attractions": "amount",
    "accommodation": "amount",
    "food": "amount",
    "transportation": "amount",
    "total": "total amount"
  }},
  "key_locations": {{
    "day_1": [
      {{
        "sequence": 1,
        "name": "Location name",
        "description": "Brief description of the location",
        "latitude": 0.0,
        "longitude": 0.0
      }},
      {{
        "sequence": 2,
        "name": "Location name",
        "description": "Brief description of the location",
        "latitude": 0.0,
        "longitude": 0.0
      }}
    ],
    "day_2": [
      {{
        "sequence": 1,
        "name": "Location name",
        "description": "Brief description of the location",
        "latitude": 0.0,
        "longitude": 0.0
      }}
    ]
  }}
}}
IMPORTANT INSTRUCTIONS FOR KEY_LOCATIONS:
- Organize locations by day using keys like "day_1", "day_2", "day_3", etc.
- Each day contains an array of locations in the order they are visited
- For each location, include:
  * "sequence": the order of visit within that day (1, 2, 3, etc.)
  * "name": the name of the location/landmark/area
  * "description": a brief description of what to expect there
  * "latitude" and "longitude": accurate GPS coordinates
- Include all major attractions, landmarks, and areas mentioned in the daily_itinerary
- Provide accurate latitude/longitude for routing on maps
- The sequence will be used to draw a route connecting the locations in order within each day

Do not include any text before or after the JSON. Only output valid JSON.
"""

        try:
            response = self.model.generate_content(prompt)
            
            # Debug: print raw response
            print(f"Raw Gemini response: {response.text[:500]}")  # First 500 chars
            
            # Clean the response text (remove markdown code blocks if present)
            response_text = response.text.strip()
            if response_text.startswith('```json'):
                response_text = response_text[7:]  # Remove ```json
            if response_text.startswith('```'):
                response_text = response_text[3:]  # Remove ```
            if response_text.endswith('```'):
                response_text = response_text[:-3]  # Remove trailing ```
            response_text = response_text.strip()
            
            # Parse the JSON response
            itinerary_json = json.loads(response_text)
            
            return itinerary_json
        except json.JSONDecodeError as e:
            print(f"JSON decode error: {str(e)}")
            print(f"Response text: {response.text}")
            raise RuntimeError(f"Failed to parse Gemini JSON response: {str(e)}")
        except Exception as e:
            raise RuntimeError(f"Failed to generate itinerary: {str(e)}")
    
    def modify_itinerary(
        self,
        current_itinerary: Dict[str, Any],
        modification_request: str,
        modification_type: str = "general"
    ) -> Dict[str, Any]:
        """
        Modify an existing itinerary based on user request.
        
        Args:
            current_itinerary: The existing itinerary JSON
            modification_request: Natural language description of the modification
            modification_type: Type of modification (add_place, remove_place, change_days, change_location, general)
        
        Returns:
            Modified itinerary as structured JSON dict
        """
        # Special handling for complete location changes
        if modification_type == "change_location":
            # Check if this is a complete destination change
            prompt_check = f"""Analyze this modification request: "{modification_request}"
            
Current destination: {current_itinerary.get('trip_overview', {}).get('destination', 'Unknown')}

Is the user asking to:
A) Change to a COMPLETELY DIFFERENT destination (requiring a new itinerary)
B) Modify something within the current location or add nearby places

Reply with ONLY 'A' or 'B', nothing else."""
            
            try:
                check_response = self.model.generate_content(prompt_check)
                intent = check_response.text.strip().upper()
                
                if intent == 'A':
                    # Complete destination change - regenerate from scratch
                    print(f"Detected complete destination change, regenerating itinerary...")
                    return self._regenerate_for_new_location(
                        modification_request,
                        current_itinerary
                    )
            except Exception as e:
                print(f"Intent check failed, proceeding with modification: {e}")
        
        # Build context-aware prompt for modifications
        prompt = f"""You are modifying an existing travel itinerary. Here is the current itinerary:

{json.dumps(current_itinerary, indent=2)}

USER REQUEST: {modification_request}

MODIFICATION TYPE: {modification_type}

INSTRUCTIONS:
1. Carefully modify the itinerary according to the user's request
2. Preserve the existing structure and format exactly
3. Keep all unchanged elements intact
4. If adding days, maintain sequential numbering and update dates accordingly
5. If removing days:
   - Remove the specified days from daily_itinerary array
   - Re-number all remaining days sequentially (1, 2, 3...)
   - Update trip_overview.duration_days to match the new count
   - Update dates if start_date is provided
   - Adjust budget_estimate proportionally
6. If changing location, update all relevant location references (destination, activities, accommodations, etc.)
7. If adding activities, place them in the appropriate time slot (morning/afternoon/evening)
8. If removing activities, keep other activities in the same day intact
9. Maintain consistency in the trip_overview (duration_days, dates, etc.)
10. Update budget_estimate if activities change significantly
11. Ensure key_locations are updated if places are added/removed

CRITICAL: Return ONLY the complete modified itinerary as valid JSON. The structure must match the original exactly.
Do not include any explanatory text before or after the JSON. Only output valid JSON.

The JSON structure MUST include all these fields:
- trip_overview (with destination, start_date, duration_days, summary)
- daily_itinerary (array of days with activities for morning/afternoon/evening)
- accommodations
- food_recommendations
- transportation
- alternative_activities
- travel_tips
- budget_estimate
- key_locations

Respond with the COMPLETE modified JSON:"""

        try:
            response = self.model.generate_content(prompt)
            
            # Clean the response text
            response_text = response.text.strip()
            if response_text.startswith('```json'):
                response_text = response_text[7:]
            if response_text.startswith('```'):
                response_text = response_text[3:]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            response_text = response_text.strip()
            
            # Parse the JSON response
            modified_itinerary = json.loads(response_text)
            
            # Validate that essential structure is preserved
            required_keys = ['trip_overview', 'daily_itinerary']
            for key in required_keys:
                if key not in modified_itinerary:
                    raise ValueError(f"Modified itinerary missing required key: {key}")
            
            # Update duration_days if daily_itinerary changed
            if 'daily_itinerary' in modified_itinerary:
                modified_itinerary['trip_overview']['duration_days'] = len(modified_itinerary['daily_itinerary'])
            
            return modified_itinerary
            
        except json.JSONDecodeError as e:
            print(f"JSON decode error in modify_itinerary: {str(e)}")
            print(f"Response text: {response.text[:500]}")
            raise RuntimeError(f"Failed to parse modified itinerary JSON: {str(e)}")
        except Exception as e:
            raise RuntimeError(f"Failed to modify itinerary: {str(e)}")
    
    def _regenerate_for_new_location(
        self,
        modification_request: str,
        current_itinerary: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Regenerate a complete itinerary for a new destination.
        Extracts trip parameters from the modification request and current itinerary.
        
        Args:
            modification_request: User's request with new destination
            current_itinerary: Current itinerary (for duration, dates, etc.)
        
        Returns:
            Newly generated itinerary for the new destination
        """
        # Extract parameters from current itinerary
        trip_overview = current_itinerary.get('trip_overview', {})
        default_duration = trip_overview.get('duration_days') or len(
            current_itinerary.get('daily_itinerary', [])
        )
        start_date = trip_overview.get('start_date')
        
        # Extract destination and duration from the user's request using AI
        extract_prompt = f"""Analyze this request: "{modification_request}"

Extract the following information:
1. The new destination name (with proper capitalization)
2. The number of days if mentioned (otherwise return null)
3. The start date if mentioned in format YYYY-MM-DD (otherwise return null)
4. The starting/departure city if mentioned (otherwise return null)

Current trip has {default_duration} days and starts on {start_date or 'unspecified date'}.

Respond ONLY with valid JSON in this format:
{{{{
  "destination": "destination name",
  "days": number or null,
  "start_date": "YYYY-MM-DD" or null,
  "starting_from": "city name" or null
}}}}

Examples:
- "Change to Paris for 5 days" → {{{{"destination": "Paris", "days": 5, "start_date": null, "starting_from": null}}}}
- "Switch to Tokyo starting June 15, 2024" → {{{{"destination": "Tokyo", "days": null, "start_date": "2024-06-15", "starting_from": null}}}}
- "change to texas for 3 days from Chicago" → {{{{"destination": "Texas", "days": 3, "start_date": null, "starting_from": "Chicago"}}}}
- "go to new york for a week starting March 1" → {{{{"destination": "New York", "days": 7, "start_date": "2024-03-01", "starting_from": null}}}}
- "modify trip to California 4 days departing from LA on Jan 10" → {{{{"destination": "California", "days": 4, "start_date": "2024-01-10", "starting_from": "Los Angeles"}}}}

IMPORTANT: 
- Apply proper title case capitalization for city/state/country names
- Extract days even if phrased as "3 day trip", "for 4 days", "a week", etc.
- Parse dates from natural language (e.g., "June 15", "March 1st", "starting tomorrow")
- Extract departure city from phrases like "from X", "departing from X", "starting from X"
- If any field is not mentioned, return null for that field"""
        
        try:
            extract_response = self.model.generate_content(extract_prompt)
            response_text = extract_response.text.strip()
            
            # Clean JSON markers
            if response_text.startswith('```json'):
                response_text = response_text[7:]
            if response_text.startswith('```'):
                response_text = response_text[3:]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            response_text = response_text.strip()
            
            extracted = json.loads(response_text)
            new_destination = extracted.get('destination', '').strip()
            duration_days = extracted.get('days') or default_duration
            extracted_start_date = extracted.get('start_date') or start_date
            extracted_starting_from = extracted.get('starting_from')
            
            print(f"Regenerating itinerary for {new_destination} ({duration_days} days, starting {extracted_start_date or 'unspecified'})")
            
            # Generate fresh itinerary for new destination
            new_itinerary = self.generate_itinerary(
                destination=new_destination,
                starting_from=extracted_starting_from,
                start_date=extracted_start_date,
                number_of_days=duration_days
            )
            
            return new_itinerary
            
        except Exception as e:
            raise RuntimeError(f"Failed to regenerate itinerary for new location: {str(e)}")