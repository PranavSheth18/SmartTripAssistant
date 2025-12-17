"""
Quick test script to verify content enrichment is working.
Run this to check if APIs are configured and working.
"""

import os
import sys

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def test_enrichment():
    """Test the content enricher"""
    print("=" * 80)
    print("CONTENT ENRICHMENT TEST")
    print("=" * 80)
    
    # Check environment variables
    print("\n1. Checking API Keys...")
    print("-" * 80)
    
    unsplash_key = os.environ.get("UNSPLASH_ACCESS_KEY")
    google_key = os.environ.get("GOOGLE_PLACES_API_KEY")
    
    print(f"UNSPLASH_ACCESS_KEY: {'✅ Set' if unsplash_key else '❌ Not set'}")
    print(f"GOOGLE_PLACES_API_KEY: {'✅ Set' if google_key else '❌ Not set'}")
    
    if not google_key:
        print("\n⚠️  WARNING: GOOGLE_PLACES_API_KEY not set!")
        print("   Map links will not work without this key.")
        print("   See ENRICHMENT_SETUP.md for instructions.")
        return
    
    # Test the enricher
    print("\n2. Testing Content Enricher...")
    print("-" * 80)
    
    try:
        from chats.content_enricher import ContentEnricher
        
        enricher = ContentEnricher()
        print("✅ ContentEnricher imported successfully")
        
        # Test location extraction
        print("\n3. Testing Location Extraction...")
        print("-" * 80)
        
        test_text = "Map link added below!\n\nShowing map for: Laguna Beach"
        locations = ContentEnricher.extract_location_names(test_text)
        print(f"Text: '{test_text}'")
        print(f"Detected locations: {locations}")
        
        if not locations:
            print("❌ No locations detected!")
        else:
            print(f"✅ Detected: {locations}")
        
        # Test coordinate fetching
        print("\n4. Testing Coordinate Fetching...")
        print("-" * 80)
        
        test_location = "Laguna Beach"
        print(f"Fetching coordinates for: {test_location}")
        
        coords = enricher.fetch_location_coordinates(test_location)
        
        if coords:
            print("✅ Coordinates fetched successfully!")
            print(f"   Latitude: {coords['lat']}")
            print(f"   Longitude: {coords['lng']}")
            print(f"   Address: {coords.get('formatted_address', 'N/A')}")
        else:
            print("❌ Failed to fetch coordinates")
            print("   Check your GOOGLE_PLACES_API_KEY")
            print("   Make sure Geocoding API is enabled in Google Cloud Console")
        
        # Test full enrichment
        print("\n5. Testing Full Enrichment...")
        print("-" * 80)
        
        enrichment = enricher.enrich_response(
            test_text,
            context_city="Laguna Beach",
            max_images=0,
            fetch_coordinates=True
        )
        
        print(f"Has enrichment: {enrichment.get('has_enrichment')}")
        print(f"Detected locations: {enrichment.get('detected_locations')}")
        print(f"Images: {len(enrichment.get('images', []))}")
        print(f"Locations with coords: {len(enrichment.get('locations', []))}")
        
        if enrichment.get('locations'):
            for loc in enrichment['locations']:
                print(f"\n✅ Location: {loc['name']}")
                print(f"   Coords: {loc['coordinates']['lat']}, {loc['coordinates']['lng']}")
        else:
            print("\n❌ No location coordinates found")
        
        print("\n" + "=" * 80)
        print("TEST COMPLETE")
        print("=" * 80)
        
        if enrichment.get('has_enrichment'):
            print("\n✅ Enrichment is working! Map links should appear in chat.")
        else:
            print("\n❌ Enrichment not working. Check the errors above.")
        
    except ImportError as e:
        print(f"❌ Import error: {e}")
        print("   Make sure you're in the Backend directory")
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    test_enrichment()
