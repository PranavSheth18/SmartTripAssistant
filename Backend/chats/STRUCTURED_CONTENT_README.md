# Structured Content System for Chat Responses

## Overview

This system parses and structures Gemini AI responses to enable rich formatting in the chat interface. It supports:

- **Markdown formatting**: Bold, italic, headings, lists, code blocks, links
- **Images**: Extracted and displayed separately with captions
- **Locations/Maps**: Identified and made clickable for map integration
- **Efficient storage**: Structured data saved in the `metadata` JSONField

## How It Works

### Backend Flow

1. **User sends a message** → Saved to database
2. **Gemini API response** → Raw text returned
3. **Content Parser** (`content_parser.py`) → Structures the response
4. **Structured data saved** → In `ChatMessage.metadata` field
5. **API returns** → Message with `structured_content` field

### Content Parser (`content_parser.py`)

The `GeminiContentParser` class extracts:

- **Images**: `![alt](url)` markdown syntax
- **Locations**: `[map:location]` or `[location:place]` markers
- **Coordinates**: Lat/lng pairs near location markers
- **Markdown blocks**: Text, lists, code, headings, etc.

#### Example Usage

```python
from chats.content_parser import GeminiContentParser

# Parse Gemini response
text = """
# Top Places in Paris

Here are the best spots:
- **Eiffel Tower** - Iconic landmark
- *Louvre Museum* - World-famous art

[map:Eiffel Tower] (48.8584, 2.2945)

![Eiffel Tower](https://example.com/eiffel.jpg)
"""

structured = GeminiContentParser.parse_response(text)
# Returns:
# {
#   'blocks': [
#     {'type': 'text', 'content': '# Top Places in Paris...'},
#     {'type': 'location', 'content': 'Eiffel Tower', 'metadata': {...}},
#     {'type': 'image', 'content': 'https://...', 'metadata': {...}}
#   ],
#   'has_images': True,
#   'has_maps': True,
#   'has_locations': True,
#   'summary': 'Top Places in Paris...',
#   'raw_text': '...'
# }
```

### Database Storage

Structured content is stored efficiently in `ChatMessage.metadata`:

```json
{
  "source": "gemini-2.5-flash",
  "content_type": "structured",
  "structured_content": {
    "blocks": [...],
    "has_images": true,
    "has_maps": true,
    "has_locations": false,
    "summary": "...",
    "raw_text": "..."
  }
}
```

**Benefits:**
- No schema changes required
- Easy to query and filter
- Raw text preserved as fallback
- Backward compatible

### API Response Format

The `ChatMessageSerializer` includes structured content:

```json
{
  "id": 123,
  "sender": "gemini",
  "message_text": "Raw response text",
  "structured_content": {
    "blocks": [...],
    "has_images": true,
    "has_maps": false,
    "summary": "..."
  },
  "metadata": {...},
  "created_at": "2025-11-24T10:30:00Z"
}
```

## Frontend Components

### 1. MarkdownRenderer (`MarkdownRenderer.tsx`)

Lightweight markdown parser supporting:
- Headings (# ## ###)
- **Bold** and *italic*
- `inline code` and ```code blocks```
- Links [text](url)
- Lists (ordered and unordered)
- Blockquotes
- Horizontal rules

```tsx
import MarkdownRenderer from '@/components/MarkdownRenderer';

<MarkdownRenderer content="# Hello\n**Bold** text" />
```

### 2. StructuredContentRenderer (`StructuredContentRenderer.tsx`)

Main component for rendering structured content:

```tsx
import StructuredContentRenderer from '@/components/StructuredContentRenderer';

<StructuredContentRenderer
  structuredContent={message.structured_content}
  onImageClick={(url, caption) => {
    // Handle image click - open in modal/gallery
  }}
  onLocationClick={(location, coords) => {
    // Handle location click - show on map
  }}
/>
```

**Features:**
- Automatically renders different content types
- Interactive images and locations
- Separates text, images, and locations
- Fallback to raw text if parsing fails

### 3. Side Panels (Optional)

Extract images and locations to separate panels:

```tsx
import { ImageGalleryPanel, LocationsPanel } from '@/components/StructuredContentRenderer';

// In a side panel
<ImageGalleryPanel 
  blocks={structuredContent.blocks}
  onImageClick={handleImageClick}
/>

<LocationsPanel
  blocks={structuredContent.blocks}
  onLocationClick={handleLocationClick}
/>
```

## Testing the System

### Backend Tests

```python
# Test the parser
from chats.content_parser import GeminiContentParser

# Test with various inputs
test_cases = [
    "Simple text",
    "# Heading\n**bold** and *italic*",
    "- Item 1\n- Item 2\n- Item 3",
    "![Alt](https://example.com/img.jpg)",
    "[map:Paris] (48.8566, 2.3522)"
]

for text in test_cases:
    result = GeminiContentParser.parse_response(text)
    print(result)
```

### Testing in Chat

Send messages that trigger different content types:

1. **Simple text**: "Tell me about Paris"
2. **Lists**: "List 5 attractions in Paris"
3. **Formatted text**: "Give me a detailed itinerary with headings"
4. **With locations**: Ask about specific places (parser will detect location mentions)

### Example Prompts

```
User: "Create a detailed 3-day Paris itinerary"
→ Should return structured content with headings, lists, and formatted days

User: "What are the top 5 restaurants in Tokyo?"
→ Should return a formatted list with bold names

User: "Tell me about the Eiffel Tower with its location"
→ Could include location data if Gemini provides coordinates
```

## Extending the System

### Adding New Content Types

1. **Update Parser** (`content_parser.py`):
```python
# Add new pattern
VIDEO_PATTERN = r'\[video:([^\]]+)\]'

# Add new extraction method
@classmethod
def _extract_videos(cls, text: str) -> List[Dict]:
    # Implementation
    pass

# Update parse_response method
videos = cls._extract_videos(text)
if videos:
    has_videos = True
    for video in videos:
        blocks.append(ContentBlock(
            type='video',
            content=video['url'],
            metadata=video
        ))
```

2. **Update Renderer** (`StructuredContentRenderer.tsx`):
```tsx
case 'video':
  return (
    <video controls className="w-full rounded-lg">
      <source src={block.content} />
    </video>
  );
```

### Customizing Markdown Styles

Edit `MarkdownRenderer.tsx` to change CSS classes:

```tsx
// Change heading sizes
const sizeClasses = {
  1: 'text-3xl font-extrabold mt-6 mb-3',  // Larger
  2: 'text-2xl font-bold mt-4 mb-2',
  // ...
};

// Change code block styles
<pre className="bg-gray-900 text-green-400 rounded-lg p-4">
```

## Performance Considerations

1. **Parser Performance**: Fast regex-based, handles responses up to 10KB efficiently
2. **Database Storage**: JSONField indexed, no additional queries needed
3. **Frontend Rendering**: Component-based, only renders what's needed
4. **Lazy Loading**: Images use `loading="lazy"` attribute

## Best Practices

1. **Always preserve raw text**: Stored in `raw_text` field for fallback
2. **Validate structured content**: Check for null before rendering
3. **Handle errors gracefully**: Fall back to plain text rendering
4. **Limit image sizes**: Use max-height and object-fit
5. **Sanitize user input**: Though Gemini responses are trusted, validate if allowing user markdown

## Migration Guide

### For Existing Messages

Existing messages without structured content will:
- Display using `message_text` field (backward compatible)
- Show plain text without special formatting
- Not break the UI

### To Add Structured Content to Old Messages

```python
from chats.models import ChatMessage
from chats.content_parser import GeminiContentParser

# Migrate existing Gemini messages
messages = ChatMessage.objects.filter(
    sender=ChatMessage.Sender.GEMINI,
    metadata__content_type__isnull=True
)

for msg in messages:
    structured = GeminiContentParser.parse_response(msg.message_text)
    msg.metadata['structured_content'] = structured
    msg.metadata['content_type'] = 'structured'
    msg.save()
```

## Troubleshooting

### Structured Content Not Showing

1. Check if `structured_content` is in API response
2. Verify `ChatMessageSerializer` includes the field
3. Check browser console for errors
4. Ensure `MarkdownRenderer` and `StructuredContentRenderer` are imported correctly

### Parser Not Detecting Content

1. Check regex patterns in `content_parser.py`
2. Verify input format matches expected patterns
3. Test parser directly with sample text
4. Add logging to see what's being extracted

### Performance Issues

1. Limit message history in chat view
2. Implement pagination for long conversations
3. Lazy load images
4. Consider caching parsed content

## Future Enhancements

- [ ] Support for tables
- [ ] Interactive maps with markers
- [ ] Image galleries with lightbox
- [ ] Code syntax highlighting
- [ ] Emoji support
- [ ] Rich text editor for user messages
- [ ] Export chat with formatting
- [ ] Search within structured content
