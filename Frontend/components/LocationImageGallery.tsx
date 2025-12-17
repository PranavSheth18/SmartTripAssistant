'use client';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import { useState, useEffect } from 'react';
import styles from './LocationImageGallery.module.css';
import LocationCard from './LocationCard';
import LocationModal from './LocationModal';
import { searchPlace, getPlaceDetails } from '@/lib/googlePlaces';

export interface LocationImageItem {
    id: string;
    image: string; // Primary image (fallback)
    images?: string[]; // Array of images for carousel (Google Places photos)
    title: string;
    description: string;
    location: string;
    // For enrichment data fetching
    tripId?: number | string;
    locationId?: number | string;
    // Pre-loaded enrichment data (optional)
    latitude?: number;
    longitude?: number;
    // Rating data (optional, can be fetched)
    rating?: number | null;
    totalRatings?: number;
    place_id?: string; // Google Place ID for fetching photos
    // Day and sequence information
    day?: number; // Which day this location belongs to
    sequence?: number; // Sequence number within the day
}

interface LocationImageGalleryProps {
    items: LocationImageItem[];
    autoplay?: boolean;
    autoplayDelay?: number;
    gap?: number;
    slidesPerView?: number;
    aspectRatio?: '5/4' | '4/3' | '16/9' | '3/2' | '1/1' | '3/4';
    showNavigation?: boolean;
    showPagination?: boolean;
    className?: string;
}

const LocationImageGallery: React.FC<LocationImageGalleryProps> = ({
    items,
    autoplay = false,
    autoplayDelay = 3000,
    gap = 22,
    slidesPerView = 1.2,
    aspectRatio = '5/4',
    showNavigation = true,
    showPagination = true,
    className = ''
}) => {
    const [selectedItem, setSelectedItem] = useState<LocationImageItem | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [itemsWithRatings, setItemsWithRatings] = useState<LocationImageItem[]>(items);

    // Fetch ratings for all items when they change
    useEffect(() => {
        const fetchRatings = async () => {
            // Start with items that already have ratings
            setItemsWithRatings(items);
            
            // Only fetch ratings for items that don't already have them
            const itemsToFetch = items.filter(item => !item.rating && !item.totalRatings);
            
            if (itemsToFetch.length === 0) {
                return;
            }

            // Fetch ratings for each item sequentially to avoid rate limits
            // Update state as each rating comes in for better UX
            for (const item of itemsToFetch) {
                try {
                    const searchResult = await searchPlace(item.title);
                    if (searchResult?.place_id) {
                        const details = await getPlaceDetails(searchResult.place_id);
                        if (details && (details.rating || details.user_ratings_total)) {
                            setItemsWithRatings(prev => 
                                prev.map(prevItem => 
                                    prevItem.id === item.id
                                        ? {
                                            ...prevItem,
                                            rating: details.rating || null,
                                            totalRatings: details.user_ratings_total || 0,
                                        }
                                        : prevItem
                                )
                            );
                        }
                    }
                } catch (error) {
                    // Silently fail - rating is optional
                    console.debug(`Rating fetch failed for ${item.title}`);
                }
                
                // Small delay to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, 200));
            }
        };

        fetchRatings();
    }, [items]);

    const handleCardClick = (item: LocationImageItem) => {
        // Find the item with ratings if available
        const itemWithRatings = itemsWithRatings.find(i => i.id === item.id) || item;
        setSelectedItem(itemWithRatings);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setTimeout(() => setSelectedItem(null), 200);
    };

    return (
        <div className={`${styles.locationImageGallery} location-image-gallery ${className}`}>
            <Swiper
                modules={[Autoplay, Navigation, Pagination]}
                spaceBetween={gap}
                slidesPerView="auto"
                autoplay={autoplay ? {
                    delay: autoplayDelay,
                    disableOnInteraction: false,
                } : false}
                navigation={showNavigation}
                pagination={showPagination ? { clickable: true } : false}
                loop={true}
                className={styles.locationSwiper + ' location-swiper'}
            >
                {itemsWithRatings.map((item) => (
                    <SwiperSlide key={item.id} className={styles.swiperSlide}>
                        <LocationCard
                            item={item}
                            aspectRatio={aspectRatio}
                            onClick={() => handleCardClick(item)}
                        />
                    </SwiperSlide>
                ))}
            </Swiper>
            <LocationModal
                item={selectedItem}
                isOpen={isModalOpen}
                onClose={handleCloseModal}
            />
        </div>
    );
};


export default LocationImageGallery;
