'use client';
/**
 * Test page for LocationMaps component
 * Visit: http://localhost:3000/test-location-maps
 * 
 * This page demonstrates the LocationMaps component with sample data.
 * Make sure to set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in .env.local
 */

import LocationMaps from '@/components/LocationMaps';
import LocationImageGallery from '@/components/LocationImageGallery';
import { LocationImageItem } from '@/components/LocationImageGallery';
import LocationModal from '@/components/LocationModal';

// Sample locations for testing
const sampleLocations: LocationImageItem[] = [
    {
        id: '1',
        image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&h=600&fit=crop',
        title: 'Taj Mahal',
        description: 'An ivory-white marble mausoleum on the right bank of the river Yamuna in Agra, Uttar Pradesh, India.',
        location: 'Agra, India',
        latitude: 27.1751,
        longitude: 78.0421,
        rating: 4.6,
        totalRatings: 125000,
    },
    {
        id: '2',
        image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800&h=600&fit=crop',
        title: 'Gateway of India',
        description: 'An arch-monument built in the early 20th century in the city of Mumbai, India.',
        location: 'Mumbai, India',
        latitude: 18.9220,
        longitude: 72.8347,
        rating: 4.5,
        totalRatings: 85000,
    },
    {
        id: '3',
        image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&h=600&fit=crop',
        title: 'Hawa Mahal',
        description: 'The Palace of Winds, a palace in Jaipur, India, constructed of red and pink sandstone.',
        location: 'Jaipur, India',
        latitude: 26.9239,
        longitude: 75.8267,
        rating: 4.4,
        totalRatings: 67000,
    },
    {
        id: '4',
        image: 'https://images.unsplash.com/photo-1609137144813-7d9921338f24?w=800&h=600&fit=crop',
        title: 'India Gate',
        description: 'A war memorial located near the Rajpath on the eastern edge of the ceremonial axis of New Delhi.',
        location: 'New Delhi, India',
        latitude: 28.6129,
        longitude: 77.2295,
        rating: 4.5,
        totalRatings: 95000,
    },
    {
        id: '5',
        image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800&h=600&fit=crop',
        title: 'Mysore Palace',
        description: 'A historical palace and a royal residence at Mysore in the Indian State of Karnataka.',
        location: 'Mysore, India',
        latitude: 12.3051,
        longitude: 76.6551,
        rating: 4.7,
        totalRatings: 78000,
    },
];

export default function TestLocationMapsPage() {
    return (
        <div className="min-h-screen bg-base-200 py-8">
            <div className="container mx-auto px-4 max-w-7xl">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-4xl font-bold mb-2">LocationMaps Test Page</h1>
                    <p className="text-base-content/70">
                        Testing the LocationMaps component with sample Indian tourist destinations
                    </p>
                </div>

                {/* Gallery Section */}
                <section className="mb-12">
                    <div className="bg-base-100 rounded-lg p-6 shadow-xl">
                        <h2 className="text-2xl font-bold mb-4">Photo Gallery View</h2>
                        <p className="text-base-content/70 mb-4">
                            Swipe through locations in a beautiful carousel
                        </p>
                        <LocationImageGallery 
                            items={sampleLocations}
                            autoplay={true}
                            autoplayDelay={3000}
                            aspectRatio="3/4"
                            showNavigation={false}
                            showPagination={false}
                        />
                    </div>
                </section>

                {/* Map Section */}
                <section className="mb-12">
                    <div className="bg-base-100 rounded-lg p-6 shadow-xl">
                        <h2 className="text-2xl font-bold mb-4">Map View</h2>
                        <p className="text-base-content/70 mb-4">
                            Hover over markers to see location cards. All locations are automatically centered and zoomed.
                        </p>
                        <LocationMaps 
                            items={sampleLocations}
                            height="500px"
                        />
                    </div>
                </section>
            </div>
        </div>
    );
}

