'use client';
import MarkdownRenderer from './MarkdownRenderer';

interface ContentBlock {
    type: 'text' | 'image' | 'map' | 'location' | 'code' | 'weather' | 'reviews';
    content: string;
    metadata?: {
        alt?: string;
        caption?: string;
        name?: string;
        coordinates?: {
            lat: number;
            lng: number;
        };
        // Weather metadata
        location?: string;
        region?: string;
        country?: string;
        temperature?: number;
        feels_like?: number;
        humidity?: number;
        description?: string;
        icon?: string;
        wind_speed?: number;
        wind_direction?: string;
        clouds?: number;
        uv_index?: number;
        visibility?: number;
        pressure?: number;
        // Reviews metadata
        location_name?: string;
        rating?: number;
        total_ratings?: number;
        price_level?: number;
        open_now?: boolean;
        reviews?: Array<{
            author: string;
            rating: number;
            text: string;
            relative_time?: string;
        }>;
    };
}

interface StructuredContent {
    blocks: ContentBlock[];
    has_images: boolean;
    has_maps: boolean;
    has_locations: boolean;
    has_weather?: boolean;
    has_reviews?: boolean;
    summary?: string;
    raw_text?: string;
}

interface StructuredContentRendererProps {
    structuredContent: StructuredContent;
    onImageClick?: (url: string, caption?: string) => void;
    onLocationClick?: (location: string, coords?: { lat: number; lng: number }) => void;
}

export default function StructuredContentRenderer({
    structuredContent,
    onImageClick,
    onLocationClick
}: StructuredContentRendererProps) {
    const { blocks, has_images, has_locations } = structuredContent;

    if (!blocks || blocks.length === 0) {
        // Fallback to raw text if available
        if (structuredContent.raw_text) {
            return <MarkdownRenderer content={structuredContent.raw_text} />;
        }
        return null;
    }

    const renderBlock = (block: ContentBlock, index: number) => {
        switch (block.type) {
            case 'text':
                return (
                    <div key={index} className="mb-2">
                        <MarkdownRenderer content={block.content} />
                    </div>
                );
            
            case 'code':
                return (
                    <div key={index} className="my-2">
                        <MarkdownRenderer content={block.content} />
                    </div>
                );

            // Skip rendering image/weather/reviews/map blocks since we don't fetch external data
            case 'image':
            case 'weather':
            case 'reviews':
            case 'location':
            case 'map':
                return null;

            default:
                return (
                    <div key={index} className="my-2">
                        <MarkdownRenderer content={block.content} />
                    </div>
                );
        }
    };

    // Only render text and code blocks now
    const textBlocks = blocks.filter(b => b.type === 'text' || b.type === 'code');

    return (
        <div className="structured-content">
            {/* Main text content */}
            <div className="text-content">
                {textBlocks.map((block, index) => renderBlock(block, index))}
            </div>
        </div>
    );
}
