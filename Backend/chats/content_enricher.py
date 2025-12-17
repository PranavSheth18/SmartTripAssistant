"""
Content enricher to add images and location data to Gemini responses.
Since Gemini is text-only, this enriches responses with external APIs.
"""

import re
import os
from typing import Dict, List, Any, Optional
import requests


class ContentEnricher:
    """Enriches text-based Gemini responses with images, location data, weather, and reviews"""
    
    def __init__(self):
        self.unsplash_api_key = os.environ.get("UNSPLASH_ACCESS_KEY")
        self.google_places_key = os.environ.get("GOOGLE_PLACES_API_KEY")
        self.weather_api_key = os.environ.get("WEATHER_API_KEY")
        # Google Places API key is reused for reviews (Places Details API)
    
    @classmethod
    def extract_location_names(cls, text: str) -> List[str]:
        """
        Extract potential location names from text.
        Looks for:
        - Capitalized phrases (likely place names)
        - Known location keywords
        - Cities and regions
        """
        locations = []
        
        # Pattern for capitalized words/phrases (likely place names)
        # Matches: "Eiffel Tower", "Louvre Museum", "Notre-Dame", "Laguna Beach"
        pattern = r'\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*(?:\s+(?:Tower|Museum|Palace|Cathedral|Temple|Fort|Park|Garden|Lake|Beach|Market|Bridge|Square|Hill|Mountain|Valley|Island|Bay|River|Castle|Monument|Memorial|Center|Centre|Building|House|Hall|Church|Mosque|Shrine|Ashram|Stepwell|Chowk|City|Town|Village|County)))\b'
        matches = re.findall(pattern, text)
        locations.extend(matches)
        
        # Also match city names (2-3 consecutive capitalized words without keywords)
        city_pattern = r'\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})\b(?!(?:\s+(?:is|are|was|were|has|have|will|would|should|could|can|may|might|must|and|or|but|the|of|in|on|at|to|for|with|by|from)))'
        city_matches = re.findall(city_pattern, text)
        for match in city_matches:
            # Only add if not already in locations and looks like a place name
            if match not in locations and len(match.split()) <= 3:
                locations.append(match)
        
        # Also look for explicit mentions after "visit", "see", "explore", "to", "in"
        action_pattern = r'(?:visit|see|explore|check out|go to|travel to|in|at|near)\s+(?:the\s+)?([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)'
        action_matches = re.findall(action_pattern, text, re.IGNORECASE)
        locations.extend(action_matches)
        
        # Remove duplicates while preserving order
        seen = set()
        unique_locations = []
        
        # Extended false positive list
        false_positives = {
            'california', 'southern', 'northern', 'eastern', 'western', 'pacific', 'coast', 'highway',
            'description', 'imagine', 'current', 'location', 'facts', 'reviews', 'weather',
            'this', 'that', 'these', 'those', 'here', 'there', 'from', 'into', 'upon', 'with',
            'route', 'terminus', 'link', 'added', 'below', 'experience', 'visitors', 'activities'
        }
        
        for loc in locations:
            loc_lower = loc.lower().strip()
            # Filter out common false positives and short words
            if (loc_lower not in seen 
                and loc_lower not in false_positives
                and len(loc) > 3  # Filter out very short words
                and not loc_lower.startswith('map ')
                and not any(char.isdigit() for char in loc)):  # Skip if contains numbers (coordinates)
                seen.add(loc_lower)
                unique_locations.append(loc.strip())
        
        return unique_locations[:5]  # Limit to top 5
    
    def fetch_location_image(self, location_name: str, city: Optional[str] = None) -> Optional[Dict[str, str]]:
        """
        Fetch an image for a location from Unsplash.
        
        Args:
            location_name: Name of the location
            city: Optional city context for better results
            
        Returns:
            Dict with image URL and metadata, or None
        """
        if not self.unsplash_api_key:
            return None
        
        try:
            # Build search query
            query = f"{location_name}"
            if city:
                query += f" {city}"
            
            # Unsplash API endpoint
            url = "https://api.unsplash.com/search/photos"
            params = {
                "query": query,
                "per_page": 1,
                "orientation": "landscape"
            }
            headers = {
                "Authorization": f"Client-ID {self.unsplash_api_key}"
            }
            
            response = requests.get(url, params=params, headers=headers, timeout=5)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("results") and len(data["results"]) > 0:
                    photo = data["results"][0]
                    return {
                        "url": photo["urls"]["regular"],
                        "thumb_url": photo["urls"]["thumb"],
                        "alt": f"{location_name}",
                        "caption": location_name,
                        "photographer": photo["user"]["name"],
                        "source": "unsplash"
                    }
        except Exception as e:
            print(f"Failed to fetch image for {location_name}: {e}")
        
        return None
    
    def fetch_location_coordinates(self, location_name: str, city: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """
        Fetch coordinates for a location using Google Places/Geocoding API.
        
        Args:
            location_name: Name of the location
            city: Optional city context
            
        Returns:
            Dict with coordinates and place details, or None
        """
        if not self.google_places_key:
            print(f"[ENRICHER] Google Places API key not configured - skipping coordinates for {location_name}")
            return None
        
        try:
            # Build search query
            query = location_name
            if city and city.lower() not in location_name.lower():
                query += f", {city}"
            
            print(f"[ENRICHER] Fetching coordinates for: {query}")
            
            # Google Geocoding API
            url = "https://maps.googleapis.com/maps/api/geocode/json"
            params = {
                "address": query,
                "key": self.google_places_key
            }
            
            response = requests.get(url, params=params, timeout=5)
            
            print(f"[ENRICHER] Google API response status: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                status = data.get("status")
                print(f"[ENRICHER] Google API status: {status}")
                
                if status == "REQUEST_DENIED":
                    error_msg = data.get("error_message", "No error message")
                    print(f"[ENRICHER] ❌ REQUEST_DENIED: {error_msg}")
                    print(f"[ENRICHER] Check your API key and make sure Geocoding API is enabled")
                    return None
                
                if data.get("results") and len(data["results"]) > 0:
                    result = data["results"][0]
                    location = result["geometry"]["location"]
                    coords = {
                        "lat": location["lat"],
                        "lng": location["lng"],
                        "formatted_address": result["formatted_address"],
                        "place_id": result.get("place_id"),
                        "source": "google_places"
                    }
                    print(f"[ENRICHER] ✅ Coordinates found: {coords['lat']}, {coords['lng']}")
                    return coords
                else:
                    print(f"[ENRICHER] ❌ No results found for: {query}")
            else:
                print(f"[ENRICHER] ❌ HTTP error: {response.status_code}")
                print(f"[ENRICHER] Response: {response.text[:200]}")
        except Exception as e:
            print(f"[ENRICHER] ❌ Exception fetching coordinates for {location_name}: {e}")
            import traceback
            traceback.print_exc()
        
        return None
    
    def fetch_weather_data(self, location_name: str, city: Optional[str] = None, coordinates: Optional[Dict[str, float]] = None) -> Optional[Dict[str, Any]]:
        """
        Fetch current weather data using WeatherAPI.com (1M free calls/month).
        
        Args:
            location_name: Name of the location
            city: Optional city context
            coordinates: Optional lat/lng dict to use directly
            
        Returns:
            Dict with weather data, or None
        """
        if not self.weather_api_key:
            print(f"[ENRICHER] Weather API key not configured - skipping weather for {location_name}")
            return None
        
        try:
            # Build query - WeatherAPI accepts location name or lat,lng
            if coordinates:
                query = f"{coordinates['lat']},{coordinates['lng']}"
            else:
                query = location_name
                if city and city.lower() not in location_name.lower():
                    query += f", {city}"
            
            print(f"[ENRICHER] Fetching weather for: {query}")
            
            # WeatherAPI.com Current Weather API
            url = "https://api.weatherapi.com/v1/current.json"
            params = {
                "key": self.weather_api_key,
                "q": query,
                "aqi": "no"  # Don't fetch air quality data
            }
            
            response = requests.get(url, params=params, timeout=5)
            
            print(f"[ENRICHER] WeatherAPI response status: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                
                weather_data = {
                    "location": data["location"]["name"],
                    "region": data["location"]["region"],
                    "country": data["location"]["country"],
                    "temperature": data["current"]["temp_c"],
                    "feels_like": data["current"]["feelslike_c"],
                    "humidity": data["current"]["humidity"],
                    "description": data["current"]["condition"]["text"],
                    "icon": data["current"]["condition"]["icon"],
                    "wind_speed": data["current"]["wind_kph"] / 3.6,  # Convert to m/s
                    "wind_direction": data["current"]["wind_dir"],
                    "pressure": data["current"]["pressure_mb"],
                    "clouds": data["current"]["cloud"],
                    "uv_index": data["current"]["uv"],
                    "visibility": data["current"]["vis_km"],
                    "timestamp": data["current"]["last_updated_epoch"],
                    "source": "weatherapi"
                }
                
                # Add precipitation data if available
                if data["current"].get("precip_mm", 0) > 0:
                    weather_data["precipitation"] = data["current"]["precip_mm"]
                
                print(f"[ENRICHER] ✅ Weather data found: {weather_data['temperature']}°C, {weather_data['description']}")
                return weather_data
            elif response.status_code == 401:
                print(f"[ENRICHER] ❌ Invalid Weather API key")
            elif response.status_code == 400:
                error_data = response.json()
                print(f"[ENRICHER] ❌ Weather API error: {error_data.get('error', {}).get('message', 'Bad request')}")
            else:
                print(f"[ENRICHER] ❌ Weather API error: {response.status_code}")
                print(f"[ENRICHER] Response: {response.text[:200]}")
        except Exception as e:
            print(f"[ENRICHER] ❌ Exception fetching weather for {location_name}: {e}")
            import traceback
            traceback.print_exc()
        
        return None
    
    def fetch_location_reviews(self, place_id: str, location_name: str) -> Optional[Dict[str, Any]]:
        """
        Fetch authentic reviews using Google Places Details API.
        
        Args:
            place_id: Google Place ID from geocoding
            location_name: Name of the location
            
        Returns:
            Dict with reviews data, or None
        """
        if not self.google_places_key:
            print(f"[ENRICHER] Google Places API key not configured - skipping reviews for {location_name}")
            return None
        
        if not place_id:
            print(f"[ENRICHER] No place_id provided - skipping reviews for {location_name}")
            return None
        
        try:
            print(f"[ENRICHER] Fetching reviews for: {location_name} (place_id: {place_id})")
            
            # Google Places Details API
            url = "https://maps.googleapis.com/maps/api/place/details/json"
            params = {
                "place_id": place_id,
                "fields": "name,rating,reviews,user_ratings_total,price_level,types,opening_hours",
                "key": self.google_places_key
            }
            
            response = requests.get(url, params=params, timeout=5)
            
            print(f"[ENRICHER] Google Places Details API response status: {response.status_code}")
            
            if response.status_code == 200:
                data = response.json()
                status = data.get("status")
                print(f"[ENRICHER] Google Places Details API status: {status}")
                
                if status == "REQUEST_DENIED":
                    error_msg = data.get("error_message", "No error message")
                    print(f"[ENRICHER] ❌ REQUEST_DENIED: {error_msg}")
                    print(f"[ENRICHER] Check your API key and make sure Places API is enabled")
                    return None
                
                if status == "OK" and "result" in data:
                    result = data["result"]
                    
                    reviews_data = {
                        "location_name": result.get("name", location_name),
                        "rating": result.get("rating"),
                        "total_ratings": result.get("user_ratings_total", 0),
                        "price_level": result.get("price_level"),
                        "types": result.get("types", []),
                        "reviews": [],
                        "source": "google_places"
                    }
                    
                    # Add opening hours if available
                    if "opening_hours" in result:
                        reviews_data["open_now"] = result["opening_hours"].get("open_now")
                    
                    # Parse reviews
                    if "reviews" in result:
                        for review in result["reviews"][:5]:  # Top 5 reviews
                            reviews_data["reviews"].append({
                                "author": review.get("author_name"),
                                "rating": review.get("rating"),
                                "text": review.get("text"),
                                "time": review.get("time"),
                                "relative_time": review.get("relative_time_description")
                            })
                    
                    print(f"[ENRICHER] ✅ Reviews found: {reviews_data['rating']}⭐ ({reviews_data['total_ratings']} reviews)")
                    return reviews_data
                else:
                    print(f"[ENRICHER] ❌ No reviews data found for place_id: {place_id}")
            else:
                print(f"[ENRICHER] ❌ HTTP error: {response.status_code}")
                print(f"[ENRICHER] Response: {response.text[:200]}")
        except Exception as e:
            print(f"[ENRICHER] ❌ Exception fetching reviews for {location_name}: {e}")
            import traceback
            traceback.print_exc()
        
        return None
    
    def enrich_response(self, text: str, context_city: Optional[str] = None, max_images: int = 0, fetch_coordinates: bool = True, fetch_weather: bool = False, fetch_reviews: bool = False) -> Dict[str, Any]:
        """
        Enrich a text response with images, location data, weather, and reviews.
        
        Args:
            text: Original text from Gemini
            context_city: City context for better image/location results
            max_images: Maximum number of images to fetch (0 = none, only fetch if user explicitly asks)
            fetch_coordinates: Whether to fetch coordinates for locations
            fetch_weather: Whether to fetch weather data (auto-detected if user asks)
            fetch_reviews: Whether to fetch reviews (auto-detected if user asks)
            
        Returns:
            Dict with enriched content including images, locations, weather, and reviews
        """
        # Extract location names from text
        location_names = self.extract_location_names(text)
        
        # If no locations found but context_city provided, use context_city
        if not location_names and context_city:
            location_names = [context_city]
        
        images = []
        locations_with_coords = []
        weather_data_list = []
        reviews_data_list = []
        
        # Check if user is explicitly asking for images
        asking_for_images = any(keyword in text.lower() for keyword in [
            'show me', 'picture', 'photo', 'image', 'what does', 'look like', 'looks like'
        ])
        
        # Check if user is asking for weather
        asking_for_weather = fetch_weather or any(keyword in text.lower() for keyword in [
            'weather', 'temperature', 'forecast', 'climate', 'hot', 'cold', 'rain', 'sunny', 'cloudy'
        ])
        
        # Check if user is asking for reviews
        asking_for_reviews = fetch_reviews or any(keyword in text.lower() for keyword in [
            'review', 'rating', 'feedback', 'opinion', 'recommend', 'worth visiting', 'good place', 'best place'
        ])
        
        # Only fetch images if explicitly requested or max_images > 0
        should_fetch_images = asking_for_images or max_images > 0
        
        # Fetch images, coordinates, weather, and reviews for detected locations
        for i, location_name in enumerate(location_names):
            coords = None
            place_id = None
            
            # Fetch coordinates if enabled and API key available
            if fetch_coordinates and self.google_places_key:
                coords_data = self.fetch_location_coordinates(location_name, context_city)
                if coords_data:
                    coords = {"lat": coords_data["lat"], "lng": coords_data["lng"]}
                    place_id = coords_data.get("place_id")
                    locations_with_coords.append({
                        "name": location_name,
                        "coordinates": coords_data
                    })
            
            # Fetch image only if requested
            if should_fetch_images and self.unsplash_api_key and i < max_images:
                image_data = self.fetch_location_image(location_name, context_city)
                if image_data:
                    images.append({
                        "location_name": location_name,
                        "image_data": image_data
                    })
            
            # Fetch weather if requested and we have coordinates or location name
            if asking_for_weather and self.weather_api_key:
                weather_data = self.fetch_weather_data(location_name, context_city, coords)
                if weather_data:
                    weather_data_list.append({
                        "location_name": location_name,
                        "weather_data": weather_data
                    })
            
            # Fetch reviews if requested and we have place_id
            if asking_for_reviews and self.google_places_key and place_id:
                reviews_data = self.fetch_location_reviews(place_id, location_name)
                if reviews_data:
                    reviews_data_list.append({
                        "location_name": location_name,
                        "reviews_data": reviews_data
                    })
        
        return {
            "detected_locations": location_names,
            "images": images,
            "locations": locations_with_coords,
            "weather": weather_data_list,
            "reviews": reviews_data_list,
            "has_enrichment": len(images) > 0 or len(locations_with_coords) > 0 or len(weather_data_list) > 0 or len(reviews_data_list) > 0
        }
    
    @classmethod
    def merge_enrichment_with_structured_content(cls, structured_content: Dict, enrichment: Dict) -> Dict:
        """
        Merge enriched data (images, locations) into structured content blocks.
        
        Args:
            structured_content: Parsed structured content from GeminiContentParser
            enrichment: Enriched data from enrich_response
            
        Returns:
            Updated structured content with enriched blocks
        """
        if not enrichment.get("has_enrichment"):
            return structured_content
        
        blocks = structured_content.get("blocks", [])
        
        # Add image blocks
        for img_data in enrichment.get("images", []):
            image_block = {
                "type": "image",
                "content": img_data["image_data"]["url"],
                "metadata": {
                    "alt": img_data["image_data"]["alt"],
                    "caption": f"{img_data['location_name']} (Photo by {img_data['image_data']['photographer']} on Unsplash)",
                    "location_name": img_data["location_name"],
                    "source": "unsplash",
                    "thumb_url": img_data["image_data"]["thumb_url"]
                }
            }
            blocks.append(image_block)
        
        # Add location blocks with coordinates
        for loc_data in enrichment.get("locations", []):
            location_block = {
                "type": "location",
                "content": loc_data["name"],
                "metadata": {
                    "name": loc_data["name"],
                    "coordinates": {
                        "lat": loc_data["coordinates"]["lat"],
                        "lng": loc_data["coordinates"]["lng"]
                    },
                    "formatted_address": loc_data["coordinates"].get("formatted_address"),
                    "place_id": loc_data["coordinates"].get("place_id"),
                    "source": "google_places"
                }
            }
            blocks.append(location_block)
        
        # Add weather blocks
        for weather_item in enrichment.get("weather", []):
            weather_block = {
                "type": "weather",
                "content": weather_item["location_name"],
                "metadata": {
                    "location": weather_item["weather_data"]["location"],
                    "region": weather_item["weather_data"].get("region"),
                    "country": weather_item["weather_data"].get("country"),
                    "temperature": weather_item["weather_data"]["temperature"],
                    "feels_like": weather_item["weather_data"]["feels_like"],
                    "humidity": weather_item["weather_data"]["humidity"],
                    "description": weather_item["weather_data"]["description"],
                    "icon": weather_item["weather_data"]["icon"],
                    "wind_speed": weather_item["weather_data"]["wind_speed"],
                    "wind_direction": weather_item["weather_data"].get("wind_direction"),
                    "pressure": weather_item["weather_data"].get("pressure"),
                    "clouds": weather_item["weather_data"]["clouds"],
                    "uv_index": weather_item["weather_data"].get("uv_index"),
                    "visibility": weather_item["weather_data"].get("visibility"),
                    "timestamp": weather_item["weather_data"]["timestamp"],
                    "source": "weatherapi"
                }
            }
            # Add precipitation data if present
            if "precipitation" in weather_item["weather_data"]:
                weather_block["metadata"]["precipitation"] = weather_item["weather_data"]["precipitation"]
            
            blocks.append(weather_block)
        
        # Add reviews blocks
        for review_item in enrichment.get("reviews", []):
            reviews_block = {
                "type": "reviews",
                "content": review_item["location_name"],
                "metadata": {
                    "location_name": review_item["reviews_data"]["location_name"],
                    "rating": review_item["reviews_data"]["rating"],
                    "total_ratings": review_item["reviews_data"]["total_ratings"],
                    "price_level": review_item["reviews_data"].get("price_level"),
                    "types": review_item["reviews_data"].get("types", []),
                    "open_now": review_item["reviews_data"].get("open_now"),
                    "reviews": review_item["reviews_data"]["reviews"],
                    "source": "google_places"
                }
            }
            blocks.append(reviews_block)
        
        # Update flags
        structured_content["blocks"] = blocks
        structured_content["has_images"] = structured_content.get("has_images", False) or len(enrichment.get("images", [])) > 0
        structured_content["has_locations"] = structured_content.get("has_locations", False) or len(enrichment.get("locations", [])) > 0
        structured_content["has_maps"] = structured_content.get("has_maps", False) or len(enrichment.get("locations", [])) > 0
        structured_content["has_weather"] = len(enrichment.get("weather", [])) > 0
        structured_content["has_reviews"] = len(enrichment.get("reviews", [])) > 0
        structured_content["enriched"] = True
        
        return structured_content
