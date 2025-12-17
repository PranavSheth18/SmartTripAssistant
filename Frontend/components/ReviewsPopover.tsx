'use client';
import React, { useState, useRef, useEffect } from 'react';
import { LuStar, LuUser, LuX, LuExternalLink } from 'react-icons/lu';
import { StarRating } from './StarRating';
import Tooltip from './Tooltip';
import styles from './ReviewsPopover.module.css';

interface Review {
    author_name: string;
    author_photo?: string;
    rating: number;
    text: string;
    relative_time: string;
}

interface ReviewsPopoverProps {
    reviews: Review[];
    rating: number;
    totalRatings: number;
    googleMapsUrl?: string;
    isLoading?: boolean;
    children: React.ReactNode;
}

const ReviewsPopover: React.FC<ReviewsPopoverProps> = ({
    reviews,
    rating,
    totalRatings,
    googleMapsUrl,
    isLoading = false,
    children,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLDivElement>(null);

    // Close popover when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                popoverRef.current &&
                !popoverRef.current.contains(event.target as Node) &&
                triggerRef.current &&
                !triggerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    // Close on ESC
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen]);

    const togglePopover = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsOpen(!isOpen);
    };

    const displayedReviews = reviews.slice(0, 10);
    const hasMoreReviews = totalRatings > displayedReviews.length;

    return (
        <div className={styles.container}>
            {/* Trigger element */}
            {!isOpen ? (
                <Tooltip text="Read Reviews" position="top">
                    <div
                        ref={triggerRef}
                        onClick={togglePopover}
                        className={styles.trigger}
                    >
                        {children}
                    </div>
                </Tooltip>
            ) : (
                <div
                    ref={triggerRef}
                    onClick={togglePopover}
                    className={styles.trigger}
                >
                    {children}
                </div>
            )}

            {/* Popover */}
            {isOpen && (
                <div ref={popoverRef} className={styles.popover}>
                    {/* Arrow */}
                    <div className={styles.arrow}></div>

                    {/* Header */}
                    <div className={styles.header}>
                        <div className={styles.headerLeft}>
                            <LuStar className={styles.headerIcon} size={18} fill="currentColor" />
                            <span className={styles.headerTitle}>Reviews</span>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className={styles.closeBtn}
                            aria-label="Close reviews"
                        >
                            <LuX size={18} />
                        </button>
                    </div>

                    {/* Overall rating */}
                    <div className={styles.overallRating}>
                        <span className={styles.ratingNumber}>{rating.toFixed(1)}</span>
                        <div className={styles.ratingDetails}>
                            <StarRating rating={Math.round(rating)} size={16} />
                            <span className={styles.totalRatings}>
                                {totalRatings.toLocaleString()} reviews
                            </span>
                        </div>
                        {googleMapsUrl && (
                            <a
                                href={googleMapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.mapsLink}
                            >
                                <LuExternalLink size={14} />
                                Maps
                            </a>
                        )}
                    </div>

                    {/* Reviews list */}
                    <div className={styles.reviewsList}>
                        {isLoading ? (
                            // Loading skeleton
                            [...Array(3)].map((_, i) => (
                                <div key={i} className={styles.reviewCardSkeleton}>
                                    <div className={styles.skeletonAvatar}></div>
                                    <div className={styles.skeletonContent}>
                                        <div className={styles.skeletonLine}></div>
                                        <div className={styles.skeletonLineShort}></div>
                                    </div>
                                </div>
                            ))
                        ) : reviews.length === 0 ? (
                            <div className={styles.emptyState}>
                                <p>No reviews available</p>
                            </div>
                        ) : (
                            <>
                                {displayedReviews.map((review, index) => (
                                    <div key={index} className={styles.reviewCard}>
                                        <div className={styles.reviewHeader}>
                                            <div className={styles.authorInfo}>
                                                {review.author_photo ? (
                                                    <img
                                                        src={review.author_photo}
                                                        alt={review.author_name}
                                                        className={styles.authorPhoto}
                                                    />
                                                ) : (
                                                    <div className={styles.authorPhotoPlaceholder}>
                                                        <LuUser size={14} />
                                                    </div>
                                                )}
                                                <div className={styles.authorDetails}>
                                                    <span className={styles.authorName}>{review.author_name}</span>
                                                    <span className={styles.reviewTime}>{review.relative_time}</span>
                                                </div>
                                            </div>
                                            <StarRating rating={review.rating} size={12} />
                                        </div>
                                        <p className={styles.reviewText}>{review.text}</p>
                                    </div>
                                ))}
                                
                                {/* Read more footer */}
                                {hasMoreReviews && googleMapsUrl && (
                                    <div className={styles.readMoreFooter}>
                                        <div className={styles.readMoreContent}>
                                            <span className={styles.readMoreText}>
                                                Read {totalRatings - displayedReviews.length} more reviews on
                                            </span>
                                            <a
                                                href={googleMapsUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={styles.readMoreLink}
                                            >
                                                Google
                                                <LuExternalLink size={14} />
                                            </a>
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReviewsPopover;

