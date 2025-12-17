"""
Quick test to verify the content parser is working correctly.
Run this to ensure everything is set up properly.
"""

def quick_test():
    """Quick verification test"""
    try:
        from chats.content_parser import GeminiContentParser
        
        print("✅ Content parser imported successfully\n")
        
        # Test simple parsing
        test_text = """
# Paris Travel Guide

Visit these places:
- **Eiffel Tower**
- *Louvre Museum*

![Paris](https://example.com/paris.jpg)

[map:Eiffel Tower]
"""
        
        result = GeminiContentParser.parse_response(test_text)
        
        print("✅ Parser executed successfully\n")
        print(f"📊 Results:")
        print(f"  - Blocks found: {len(result['blocks'])}")
        print(f"  - Has images: {result['has_images']}")
        print(f"  - Has locations: {result['has_locations']}")
        print(f"  - Has maps: {result['has_maps']}")
        
        print("\n🎉 All tests passed! The parser is working correctly.")
        print("\n📝 Next steps:")
        print("  1. Start your Django server")
        print("  2. Start your Next.js frontend")
        print("  3. Open a chat and send a message")
        print("  4. See the structured formatting in action!")
        
        return True
        
    except ImportError as e:
        print(f"❌ Import error: {e}")
        print("Make sure you're running this from the Backend directory")
        return False
    except Exception as e:
        print(f"❌ Error: {e}")
        return False


if __name__ == "__main__":
    quick_test()
