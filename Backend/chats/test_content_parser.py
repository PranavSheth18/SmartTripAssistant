"""
Example usage and test cases for the structured content parser.
Run this file to see examples of how different inputs are parsed.
"""

from chats.content_parser import GeminiContentParser


def test_parser():
    """Test various content types with the parser"""
    
    print("=" * 80)
    print("STRUCTURED CONTENT PARSER - EXAMPLES")
    print("=" * 80)
    
    # Test Case 1: Simple Text
    print("\n1. SIMPLE TEXT")
    print("-" * 80)
    text1 = "Paris is a beautiful city with many attractions to visit."
    result1 = GeminiContentParser.parse_response(text1)
    print(f"Input: {text1}")
    print(f"Result: {result1}")
    
    # Test Case 2: Markdown Formatting
    print("\n2. MARKDOWN FORMATTING")
    print("-" * 80)
    text2 = """
# Paris Travel Guide

## Top Attractions

Here are the **must-see** places in Paris:

- **Eiffel Tower** - The iconic symbol of Paris
- *Louvre Museum* - Home to the Mona Lisa
- `Notre-Dame Cathedral` - Gothic masterpiece

### Getting Around

Paris has an excellent *public transportation* system including:
1. Metro (fastest)
2. Bus (scenic)
3. RER (suburban)

> "Paris is always a good idea." - Audrey Hepburn

Visit [Official Tourism Site](https://www.parisinfo.com) for more info.
"""
    result2 = GeminiContentParser.parse_response(text2)
    print(f"Input: {text2[:100]}...")
    print(f"Blocks found: {len(result2['blocks'])}")
    print(f"Has headings: {result2['has_headings']}" if 'has_headings' in result2 else "")
    print(f"Has lists: {result2['has_lists']}" if 'has_lists' in result2 else "")
    
    # Test Case 3: With Images
    print("\n3. CONTENT WITH IMAGES")
    print("-" * 80)
    text3 = """
The Eiffel Tower is magnificent!

![Eiffel Tower at sunset](https://example.com/eiffel-sunset.jpg)

Here are more views:
![Day view](https://example.com/eiffel-day.jpg)
![Night view](https://example.com/eiffel-night.jpg)
"""
    result3 = GeminiContentParser.parse_response(text3)
    print(f"Input: {text3[:100]}...")
    print(f"Has images: {result3['has_images']}")
    print(f"Number of blocks: {len(result3['blocks'])}")
    image_blocks = [b for b in result3['blocks'] if b['type'] == 'image']
    print(f"Images found: {len(image_blocks)}")
    for img in image_blocks:
        print(f"  - {img['metadata']['alt']}: {img['content']}")
    
    # Test Case 4: With Locations
    print("\n4. CONTENT WITH LOCATIONS")
    print("-" * 80)
    text4 = """
Visit these amazing places:

[map:Eiffel Tower] - The most famous landmark
Location: 48.8584, 2.2945

[location:Louvre Museum]
One of the world's largest museums
"""
    result4 = GeminiContentParser.parse_response(text4)
    print(f"Input: {text4}")
    print(f"Has locations: {result4['has_locations']}")
    print(f"Has maps: {result4['has_maps']}")
    location_blocks = [b for b in result4['blocks'] if b['type'] in ['location', 'map']]
    print(f"Locations found: {len(location_blocks)}")
    for loc in location_blocks:
        print(f"  - {loc['content']}")
        if loc['metadata'] and 'coordinates' in loc['metadata']:
            coords = loc['metadata']['coordinates']
            print(f"    Coordinates: {coords['lat']}, {coords['lng']}")
    
    # Test Case 5: Code Block
    print("\n5. CONTENT WITH CODE")
    print("-" * 80)
    text5 = """
Here's how to fetch data:

```python
import requests

def get_weather(city):
    response = requests.get(f"https://api.weather.com/{city}")
    return response.json()
```

Use `requests` library for HTTP calls.
"""
    result5 = GeminiContentParser.parse_response(text5)
    print(f"Input: {text5[:100]}...")
    print(f"Number of blocks: {len(result5['blocks'])}")
    
    # Test Case 6: Complex Mixed Content
    print("\n6. COMPLEX MIXED CONTENT")
    print("-" * 80)
    text6 = """
# 3-Day Paris Itinerary

## Day 1: Classic Landmarks

Start your journey with these iconic spots:

1. **Morning**: Eiffel Tower [map:Eiffel Tower]
   - Arrive early (9 AM) to avoid crowds
   - Take the elevator to the top
   
2. **Afternoon**: Seine River Cruise
   - Duration: *1 hour*
   - Great photo opportunities
   
3. **Evening**: Dinner at Montmartre

![Eiffel Tower](https://example.com/eiffel.jpg)

## Day 2: Art & Culture

Visit world-famous museums:

- Louvre Museum [location:Louvre]
- Musée d'Orsay
- Centre Pompidou

> Book tickets online to skip the lines!

### Transportation Tips

```
Metro Lines to Use:
- Line 1: East-West
- Line 6: Elevated views
- Line 4: North-South
```

**Pro Tip**: Get a `Paris Museum Pass` for unlimited access.

---

For more information, visit [Paris Tourism](https://www.parisinfo.com).
"""
    result6 = GeminiContentParser.parse_response(text6)
    print(f"Input: {text6[:150]}...")
    print(f"\nParsing Results:")
    print(f"  - Total blocks: {len(result6['blocks'])}")
    print(f"  - Has images: {result6['has_images']}")
    print(f"  - Has locations: {result6['has_locations']}")
    print(f"  - Has maps: {result6['has_maps']}")
    print(f"  - Summary: {result6['summary'][:100]}...")
    
    print(f"\nBlock breakdown:")
    for i, block in enumerate(result6['blocks']):
        content_preview = block['content'][:50].replace('\n', ' ')
        print(f"  {i+1}. {block['type']}: {content_preview}...")
    
    # Test Case 7: Empty/Null Input
    print("\n7. EDGE CASES")
    print("-" * 80)
    result_empty = GeminiContentParser.parse_response("")
    result_none = GeminiContentParser.parse_response(None)
    print(f"Empty string: {len(result_empty['blocks'])} blocks")
    print(f"None value: {len(result_none['blocks'])} blocks")
    
    print("\n" + "=" * 80)
    print("TEST COMPLETE")
    print("=" * 80)


def show_metadata_example():
    """Show how metadata is extracted"""
    print("\n" + "=" * 80)
    print("METADATA EXTRACTION EXAMPLE")
    print("=" * 80)
    
    text = """
# Travel Guide

Visit [official site](https://example.com) for details.

Here's some `code`:
```python
print("Hello")
```

**List of items:**
1. First
2. Second
"""
    
    metadata = GeminiContentParser.extract_metadata(text)
    print(f"\nText: {text[:100]}...")
    print(f"\nExtracted Metadata:")
    for key, value in metadata.items():
        print(f"  - {key}: {value}")


if __name__ == "__main__":
    test_parser()
    show_metadata_example()
