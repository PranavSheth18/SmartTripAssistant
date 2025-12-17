"""
Content parser for structuring Gemini AI responses.
Extracts different content types like text, images, maps, lists, and metadata.
"""

import re
from typing import Dict, List, Any
from dataclasses import dataclass, asdict


@dataclass
class ContentBlock:
    """Represents a structured content block"""
    type: str  # 'text', 'image', 'map', 'location', 'list', 'code'
    content: str
    metadata: Dict[str, Any] = None
    
    def to_dict(self):
        return asdict(self)


class GeminiContentParser:
    """Parse and structure Gemini AI responses into different content types"""
    
    # Regex patterns for content extraction
    IMAGE_PATTERN = r'!\[([^\]]*)\]\(([^\)]+)\)'
    MAP_PATTERN = r'\[map:([^\]]+)\]|\[location:([^\]]+)\]'
    COORDINATES_PATTERN = r'(-?\d+\.\d+),\s*(-?\d+\.\d+)'
    URL_PATTERN = r'https?://[^\s<>"{}|\\^`\[\]]+'
    
    @classmethod
    def parse_response(cls, text: str) -> Dict[str, Any]:
        """
        Parse Gemini response into structured content blocks.
        
        Args:
            text: Raw text from Gemini API
            
        Returns:
            Dictionary with structured content blocks and metadata
        """
        if not text or not text.strip():
            return {
                'blocks': [],
                'has_images': False,
                'has_maps': False,
                'has_locations': False,
                'summary': ''
            }
        
        blocks = []
        has_images = False
        has_maps = False
        has_locations = False
        
        # Extract images
        images = cls._extract_images(text)
        if images:
            has_images = True
            for img in images:
                blocks.append(ContentBlock(
                    type='image',
                    content=img['url'],
                    metadata={'alt': img['alt'], 'caption': img['alt']}
                ))
                # Remove image markdown from text
                text = text.replace(f"![{img['alt']}]({img['url']})", '')
        
        # Extract map/location references
        locations = cls._extract_locations(text)
        if locations:
            has_locations = True
            has_maps = True
            for loc in locations:
                blocks.append(ContentBlock(
                    type='location' if loc.get('coordinates') else 'map',
                    content=loc['name'],
                    metadata=loc
                ))
                # Remove location markers from text
                if loc.get('marker'):
                    text = text.replace(loc['marker'], '')
        
        # Parse markdown text into blocks
        text_blocks = cls._parse_markdown_blocks(text.strip())
        blocks.extend(text_blocks)
        
        # Generate summary (first 150 chars of meaningful text)
        summary = cls._generate_summary(text_blocks)
        
        return {
            'blocks': [block.to_dict() for block in blocks],
            'has_images': has_images,
            'has_maps': has_maps,
            'has_locations': has_locations,
            'summary': summary,
            'raw_text': text.strip()  # Keep raw text for fallback
        }
    
    @classmethod
    def _extract_images(cls, text: str) -> List[Dict[str, str]]:
        """Extract image URLs and alt text from markdown"""
        images = []
        matches = re.finditer(cls.IMAGE_PATTERN, text)
        for match in matches:
            alt_text = match.group(1) or 'Image'
            url = match.group(2)
            images.append({'alt': alt_text, 'url': url})
        return images
    
    @classmethod
    def _extract_locations(cls, text: str) -> List[Dict[str, Any]]:
        """Extract location and map references"""
        locations = []
        
        # Look for explicit map/location markers
        matches = re.finditer(cls.MAP_PATTERN, text)
        for match in matches:
            location_name = match.group(1) or match.group(2)
            marker = match.group(0)
            
            # Try to find coordinates near this location
            coords = cls._find_nearby_coordinates(text, match.start())
            
            loc_data = {
                'name': location_name,
                'marker': marker
            }
            
            if coords:
                loc_data['coordinates'] = coords
            
            locations.append(loc_data)
        
        return locations
    
    @classmethod
    def _find_nearby_coordinates(cls, text: str, position: int, window: int = 100) -> Dict[str, float]:
        """Find coordinates near a given position in text"""
        start = max(0, position - window)
        end = min(len(text), position + window)
        snippet = text[start:end]
        
        match = re.search(cls.COORDINATES_PATTERN, snippet)
        if match:
            return {
                'lat': float(match.group(1)),
                'lng': float(match.group(2))
            }
        return None
    
    @classmethod
    def _parse_markdown_blocks(cls, text: str) -> List[ContentBlock]:
        """Parse text into structured markdown blocks"""
        blocks = []
        
        if not text:
            return blocks
        
        # Split by double newlines to get paragraphs/sections
        sections = re.split(r'\n\s*\n', text)
        
        for section in sections:
            section = section.strip()
            if not section:
                continue
            
            # Detect block type
            block_type, content = cls._detect_block_type(section)
            
            if content:
                blocks.append(ContentBlock(
                    type=block_type,
                    content=content,
                    metadata=None
                ))
        
        return blocks
    
    @classmethod
    def _detect_block_type(cls, text: str) -> tuple:
        """Detect the type of markdown block"""
        
        # Code block
        if text.startswith('```'):
            return 'code', text
        
        # Heading
        if text.startswith('#'):
            return 'text', text
        
        # Unordered list
        if re.match(r'^[\*\-\+]\s', text, re.MULTILINE):
            return 'text', text
        
        # Ordered list
        if re.match(r'^\d+\.\s', text, re.MULTILINE):
            return 'text', text
        
        # Table
        if '|' in text and text.count('|') > 2:
            return 'text', text
        
        # Regular text/paragraph
        return 'text', text
    
    @classmethod
    def _generate_summary(cls, blocks: List[ContentBlock]) -> str:
        """Generate a short summary from text blocks"""
        for block in blocks:
            if block.type == 'text' and block.content:
                # Remove markdown syntax for summary
                clean_text = re.sub(r'[#*_`\[\]()]', '', block.content)
                clean_text = clean_text.strip()
                if clean_text:
                    return clean_text[:150] + ('...' if len(clean_text) > 150 else '')
        return ''
    
    @classmethod
    def extract_metadata(cls, text: str) -> Dict[str, Any]:
        """
        Extract useful metadata from the response.
        This can be extended based on your needs.
        """
        metadata = {
            'word_count': len(text.split()),
            'has_urls': bool(re.search(cls.URL_PATTERN, text)),
            'has_code': '```' in text,
            'has_lists': bool(re.search(r'^[\*\-\+\d]+[\.\)]\s', text, re.MULTILINE)),
            'has_headings': bool(re.search(r'^#{1,6}\s', text, re.MULTILINE)),
            'has_tables': '|' in text and text.count('|') > 2
        }
        return metadata
