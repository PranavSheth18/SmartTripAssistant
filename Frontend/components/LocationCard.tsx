'use client';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { LocationImageItem } from './LocationImageGallery';
import styles from './LocationImageGallery.module.css';
import { StarRating } from './StarRating';
import { LuMapPin, LuChevronLeft, LuChevronRight } from 'react-icons/lu';

interface LocationCardProps {
    item: LocationImageItem;
    aspectRatio: '5/4' | '4/3' | '16/9' | '3/2' | '1/1' | '3/4';
    onClick: () => void;
}

const LocationCard: React.FC<LocationCardProps> = ({ item, aspectRatio, onClick }) => {
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [isAutoPlaying, setIsAutoPlaying] = useState(true);
    const images = item.images && item.images.length > 0 ? item.images : [item.image];
    const hasMultipleImages = images.length > 1;

    const getAspectRatioClass = () => {
        switch (aspectRatio) {
            case '5/4':
                return 'aspect-[5/4]';
            case '4/3':
                return 'aspect-[4/3]';
            case '16/9':
                return 'aspect-[16/9]';
            case '3/2':
                return 'aspect-[3/2]';
            case '1/1':
                return 'aspect-[1/1]';
            case '3/4':
                return 'aspect-[3/4]';
            default:
                return 'aspect-[5/4]';
        }
    };

    // Preload next image to prevent flickering
    useEffect(() => {
        if (!hasMultipleImages) return;

        const nextIndex = (currentImageIndex + 1) % images.length;
        const img = new window.Image();
        img.src = images[nextIndex];
    }, [currentImageIndex, images, hasMultipleImages]);

    // Autoplay effect - change image every 5 seconds
    useEffect(() => {
        if (!hasMultipleImages || !isAutoPlaying) return;

        const interval = setInterval(() => {
            setCurrentImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
        }, 5000); // 5 seconds per image

        return () => clearInterval(interval);
    }, [hasMultipleImages, images.length, isAutoPlaying]);

    const handlePrev = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsAutoPlaying(false); // Pause autoplay when user manually navigates
        setCurrentImageIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
    };

    const handleNext = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsAutoPlaying(false); // Pause autoplay when user manually navigates
        setCurrentImageIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
    };

    return (
        <div className={styles.slideContainer} onClick={onClick}>
            <div className={`relative ${styles.imageContainer} ${getAspectRatioClass()} bg-gray-800`}>
                {/* Background image with Ken Burns effect */}
                <Image
                    src={images[currentImageIndex]}
                    alt={`${item.title} - Image ${currentImageIndex + 1}`}
                    width={1000}
                    height={1000}
                    className={`${styles.locationCardImage} ${styles.kenBurnsEffect}`}
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    priority={currentImageIndex === 0}
                />

                {/* Navigation arrows for carousel - top corners */}
                {hasMultipleImages && (
                    <>
                        <button
                            onClick={handlePrev}
                            className="absolute right-13 top-3 z-20 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-all"
                            aria-label="Previous image"
                        >
                            <LuChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                            onClick={handleNext}
                            className="absolute right-2 top-3 z-20 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-all"
                            aria-label="Next image"
                        >
                            <LuChevronRight className="w-5 h-5" />
                        </button>
                        <div className="absolute top-3 left-3 z-20 bg-black/50 text-white text-xs px-2 py-1 rounded">
                            {currentImageIndex + 1} / {images.length}
                        </div>
                    </>
                )}

                {/* Dark gradient overlay - bottom to top */}
                <div className={styles.gradientOverlay} />

                {/* Content overlay */}
                <div className={styles.contentOverlay + ' location-content-overlay'}>
                    <div className={styles.contentWrapper + ' location-content-wrapper'}>
                        {/* Star Rating */}
                        {item.rating && item.totalRatings !== undefined && (
                            <div className="mb-2">
                                <StarRating 
                                    rating={item.rating} 
                                    size={14}
                                    showCount={true}
                                    totalRatings={item.totalRatings}
                                    className="lightText"
                                />
                            </div>
                        )}
                        <h3 className={styles.title + ' location-title'}>
                            {item.title}
                        </h3>
                        <div className={styles.locationWrapper + ' location-location-wrapper'}>
                            <LuMapPin className={styles.locationIcon + ' location-map-icon'} />
                            <span className={styles.locationText + ' location-location-text'}>{item.location}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LocationCard;

