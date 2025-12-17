'use client';
import Image from 'next/image';
import { LocationImageItem } from './LocationImageGallery';
import { useEffect, useState } from 'react';
import WeatherWidget from './WeatherWidget';
import ReviewsPopover from './ReviewsPopover';
import { StarRating } from './StarRating';
import { LuExternalLink, LuMapPin, LuX, LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { searchAndGetPlaceDetails, PlaceDetails, getPlacePhotoUrl } from '@/lib/googlePlaces';
import { fetchWeatherByLocation, fetchWeather, WeatherData } from '@/lib/weatherApi';

interface LocationModalProps {
    item: LocationImageItem | null;
    isOpen: boolean;
    onClose: () => void;
}

const LocationModal: React.FC<LocationModalProps> = ({ item, isOpen, onClose }) => {
    const [placeDetails, setPlaceDetails] = useState<PlaceDetails | null>(null);
    const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
    const [isLoadingReviews, setIsLoadingReviews] = useState(false);
    const [isLoadingWeather, setIsLoadingWeather] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [images, setImages] = useState<string[]>([]);
    const [isAutoPlaying, setIsAutoPlaying] = useState(true);

    // Handle ESC key to close modal
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    useEffect(() => {
        if (isOpen && item) {
            // Set images - use images array if available, otherwise use single image
            const itemImages = item.images && item.images.length > 0 ? item.images : [item.image];
            setImages(itemImages);
            setCurrentImageIndex(0);
            setIsAutoPlaying(true);

            setIsLoadingReviews(true);
            searchAndGetPlaceDetails(item.title)
                .then((details) => {
                    setPlaceDetails(details);

                    // If we have place details with photos, add them to images
                    if (details?.photos && details.photos.length > 0) {
                        const photoUrls = details.photos.map(photo => 
                            getPlacePhotoUrl(photo.photo_reference, 800)
                        );
                        // Combine with existing images, prioritizing Google photos
                        setImages([...photoUrls, ...itemImages.filter(img => !photoUrls.includes(img))]);
                    }

                    if (details?.geometry?.location) {
                        fetchWeather(
                            details.geometry.location.lat,
                            details.geometry.location.lng,
                            item.title
                        ).then(setWeatherData);
                    }
                })
                .finally(() => setIsLoadingReviews(false));

            // Fetch weather data - start with location name
            setIsLoadingWeather(true);

            // Use coordinates if available, otherwise geocode by name
            if (item.latitude && item.longitude) {
                fetchWeather(item.latitude, item.longitude, item.title)
                    .then(setWeatherData)
                    .finally(() => setIsLoadingWeather(false));
            } else {
                fetchWeatherByLocation(item.title)
                    .then(setWeatherData)
                    .finally(() => setIsLoadingWeather(false));
            }
        } else {
            setPlaceDetails(null);
            setWeatherData(null);
            setImages([]);
            setCurrentImageIndex(0);
        }
    }, [isOpen, item]);

    // Preload next image to prevent flickering
    useEffect(() => {
        if (!isOpen || images.length <= 1) return;

        const nextIndex = (currentImageIndex + 1) % images.length;
        const img = new window.Image();
        img.src = images[nextIndex];
    }, [currentImageIndex, images, isOpen]);

    // Autoplay effect - change image every 5 seconds
    useEffect(() => {
        if (!isOpen || images.length <= 1 || !isAutoPlaying) return;

        const interval = setInterval(() => {
            setCurrentImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
        }, 5000); // 5 seconds per image

        return () => clearInterval(interval);
    }, [isOpen, images.length, isAutoPlaying]);

    if (!isOpen || !item) {
        return null;
    }

    // Transform Google reviews to widget format
    const reviews = placeDetails?.reviews?.map((r) => ({
        author_name: r.author_name,
        author_photo: r.profile_photo_url,
        rating: r.rating,
        text: r.text,
        relative_time: r.relative_time_description,
    })) || [];

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm transition-opacity duration-200"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-[75vw] max-h-[80vh] bg-base-100 dark:bg-base-200 rounded-2xl shadow-2xl flex transform transition-all duration-300 scale-100"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-20 btn btn-circle bg-base-200/80 dark:bg-base-300/80 hover:bg-base-300 dark:hover:bg-base-400 border-0 backdrop-blur-sm"
                    aria-label="Close modal"
                    title="Close modal"
                >
                    <LuX size={20} />
                </button>

                {/* Image Section */}
                <div className="relative rounded-l-2xl w-[400px] min-h-[540px] shrink-0 overflow-hidden bg-gray-800">
                    <div className="relative h-full">
                        {/* Background image with Ken Burns effect */}
                        <Image
                            src={images[currentImageIndex] || item.image}
                            alt={`${item.title} - Image ${currentImageIndex + 1}`}
                            fill
                            className="object-cover kenburns-animation"
                            sizes="500px"
                            priority={currentImageIndex === 0}
                        />

                        {images.length > 1 && (
                            <>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const newIndex = currentImageIndex > 0 ? currentImageIndex - 1 : images.length - 1;
                                        setCurrentImageIndex(newIndex);
                                    }}
                                    className="absolute right-15 top-4 z-20 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-all"
                                    aria-label="Previous image"
                                >
                                    <LuChevronLeft className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        const newIndex = currentImageIndex < images.length - 1 ? currentImageIndex + 1 : 0;
                                        setCurrentImageIndex(newIndex);
                                    }}
                                    className="absolute right-4 top-4 z-20 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-all"
                                    aria-label="Next image"
                                >
                                    <LuChevronRight className="w-5 h-5" />
                                </button>
                                <div className="absolute top-4 left-4 z-20 bg-black/50 text-white text-xs px-3 py-1.5 rounded-full">
                                    {currentImageIndex + 1} / {images.length}
                                </div>
                            </>
                        )}

                        {/* Gradient overlay on image */}
                        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/20 to-transparent" />

                        {/* Title overlay on image */}
                        <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                            {/* Star Rating with Reviews Popover */}
                            {placeDetails?.rating && placeDetails?.user_ratings_total !== undefined && (
                                <div className="mb-3">
                                    <ReviewsPopover
                                        reviews={reviews}
                                        rating={placeDetails.rating}
                                        totalRatings={placeDetails.user_ratings_total}
                                        googleMapsUrl={placeDetails.url}
                                        isLoading={isLoadingReviews}
                                    >
                                        <div className="flex items-center gap-2 cursor-pointer hover:underline transition-all" title="Read Reviews">
                                            <StarRating
                                                rating={placeDetails.rating}
                                                size={16}
                                                showCount={true}
                                                totalRatings={placeDetails.user_ratings_total}
                                                className="lightText"
                                            />
                                        </div>
                                    </ReviewsPopover>
                                </div>
                            )}
                            <h2 className="text-2xl font-bold mb-2 drop-shadow-lg">
                                {item.title}
                            </h2>
                            <div className="flex items-center gap-2 text-white/90">
                                <LuMapPin size={16} />
                                <span className="text-md">{item.location}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content Section - Scrollable */}
                <div className="flex-1 overflow-y-auto max-h-[90vh]">
                    <div className="p-6 md:p-8 space-y-6">
                        {/* About Section */}
                        <div className="prose prose-lg dark:prose-invert max-w-none">
                            <h3 className="text-xl font-semibold mb-3 text-base-content">
                                About {item.title}
                            </h3>
                            <p className="text-base leading-relaxed text-base-content/90 whitespace-pre-line">
                                {item.description || 'No description available.'}
                            </p>
                            <div className="flex align-center gap-4">
                                <a
                                    href={placeDetails?.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-secondary flex items-center gap-2 mt-5"
                                >
                                    View on Maps <LuExternalLink size={16} />
                                </a>
                            </div>
                        </div>

                        {/* Weather Widget */}
                        <div>
                            <WeatherWidget
                                weather={weatherData}
                                isLoading={isLoadingWeather}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LocationModal;
