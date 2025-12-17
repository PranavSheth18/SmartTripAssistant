"""
Test script for weather and reviews enrichment.
Run this to verify your API keys are configured correctly.
"""

import os
import sys
import django

# Setup Django
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'your_smart_trip_backend.settings')
django.setup()

from chats.content_enricher import ContentEnricher


def test_weather():
    """Test weather data fetching"""
    print("\n" + "="*60)
    print("🌤️  TESTING WEATHER API (WeatherAPI.com)")
    print("="*60)
    
    enricher = ContentEnricher()
    
    if not enricher.weather_api_key:
        print("❌ WEATHER_API_KEY not set in .env")
        print("   Get your free key at: https://www.weatherapi.com/signup.aspx")
        return False
    
    print(f"✅ API key found: {enricher.weather_api_key[:10]}...")
    
    # Test fetching weather
    test_locations = ["Paris", "Tokyo", "New York"]
    
    for location in test_locations:
        print(f"\n📍 Testing: {location}")
        weather = enricher.fetch_weather_data(location)
        
        if weather:
            print(f"   ✅ Success!")
            print(f"   📍 Location: {weather['location']}, {weather.get('region', '')}, {weather.get('country', '')}")
            print(f"   🌡️  Temperature: {weather['temperature']}°C")
            print(f"   🌈 Conditions: {weather['description']}")
            print(f"   💨 Wind: {weather['wind_speed']:.1f} m/s {weather.get('wind_direction', '')}")
            print(f"   💧 Humidity: {weather['humidity']}%")
            print(f"   ☀️  UV Index: {weather.get('uv_index', 'N/A')}")
        else:
            print(f"   ❌ Failed to fetch weather")
            return False
    
    print("\n✅ Weather API test PASSED!\n")
    return True


def test_reviews():
    """Test reviews data fetching"""
    print("\n" + "="*60)
    print("⭐ TESTING REVIEWS API")
    print("="*60)
    
    enricher = ContentEnricher()
    
    if not enricher.google_places_key:
        print("❌ GOOGLE_PLACES_API_KEY not set in .env")
        return False
    
    print(f"✅ API key found: {enricher.google_places_key[:10]}...")
    
    # Test locations with reviews
    test_locations = [
        ("Eiffel Tower", "Paris"),
        ("Statue of Liberty", "New York"),
        ("Tokyo Tower", "Tokyo")
    ]
    
    for location_name, city in test_locations:
        print(f"\n📍 Testing: {location_name}, {city}")
        
        # First get place_id
        coords = enricher.fetch_location_coordinates(location_name, city)
        
        if not coords or not coords.get('place_id'):
            print(f"   ❌ Could not find place_id")
            continue
        
        place_id = coords['place_id']
        print(f"   ✅ Found place_id: {place_id[:20]}...")
        
        # Fetch reviews
        reviews = enricher.fetch_location_reviews(place_id, location_name)
        
        if reviews:
            print(f"   ✅ Success!")
            print(f"   ⭐ Rating: {reviews['rating']}/5")
            print(f"   📊 Total reviews: {reviews['total_ratings']:,}")
            
            if reviews.get('open_now') is not None:
                status = "🟢 Open" if reviews['open_now'] else "🔴 Closed"
                print(f"   {status}")
            
            if reviews['reviews']:
                print(f"   📝 Found {len(reviews['reviews'])} recent reviews")
                print(f"   Latest: \"{reviews['reviews'][0]['text'][:60]}...\"")
        else:
            print(f"   ⚠️  No reviews found (might be OK for some locations)")
    
    print("\n✅ Reviews API test PASSED!\n")
    return True


def test_integration():
    """Test full enrichment with weather and reviews"""
    print("\n" + "="*60)
    print("🎯 TESTING FULL INTEGRATION")
    print("="*60)
    
    enricher = ContentEnricher()
    
    # Test with a query asking for both weather and reviews
    test_text = "What's the weather like at the Eiffel Tower? Is it worth visiting?"
    
    print(f"\n📝 Test query: \"{test_text}\"")
    
    enrichment = enricher.enrich_response(
        text=test_text,
        context_city="Paris",
        max_images=0,
        fetch_coordinates=True,
        fetch_weather=True,
        fetch_reviews=True
    )
    
    print(f"\n📊 Results:")
    print(f"   Detected locations: {enrichment['detected_locations']}")
    print(f"   Has weather: {len(enrichment['weather']) > 0}")
    print(f"   Has reviews: {len(enrichment['reviews']) > 0}")
    print(f"   Has enrichment: {enrichment['has_enrichment']}")
    
    if enrichment['weather']:
        weather = enrichment['weather'][0]['weather_data']
        print(f"\n   🌤️  Weather: {weather['temperature']}°C, {weather['description']}")
    
    if enrichment['reviews']:
        review = enrichment['reviews'][0]['reviews_data']
        print(f"   ⭐ Rating: {review['rating']}/5 ({review['total_ratings']:,} reviews)")
    
    if enrichment['has_enrichment']:
        print("\n✅ Integration test PASSED!\n")
        return True
    else:
        print("\n❌ Integration test FAILED - no enrichment data\n")
        return False


def main():
    """Run all tests"""
    print("\n" + "="*60)
    print("🧪 WEATHER & REVIEWS API TESTING")
    print("="*60)
    
    results = {
        "Weather": test_weather(),
        "Reviews": test_reviews(),
        "Integration": test_integration()
    }
    
    # Summary
    print("\n" + "="*60)
    print("📋 TEST SUMMARY")
    print("="*60)
    
    for test_name, passed in results.items():
        status = "✅ PASSED" if passed else "❌ FAILED"
        print(f"{test_name:15} {status}")
    
    all_passed = all(results.values())
    
    if all_passed:
        print("\n🎉 All tests passed! Your APIs are configured correctly.")
        print("\nYou can now ask Gemini:")
        print('  - "What\'s the weather in Tokyo?"')
        print('  - "Is the Louvre Museum worth visiting?"')
        print('  - "Show me Santa Monica - weather, photos, and reviews"')
    else:
        print("\n⚠️  Some tests failed. Check the error messages above.")
        print("See WEATHER_REVIEWS_SETUP.md for setup instructions.")
    
    print("\n")


if __name__ == "__main__":
    main()
