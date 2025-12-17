'use client';
import React from 'react';
import { LuStar, LuUser, LuExternalLink } from 'react-icons/lu';
import { StarRating } from './StarRating';
import styles from './ReviewsWidget.module.css';

interface Review {
    author_name: string;
    author_photo?: string;
    rating: number;
    text: string;
    relative_time: string;
}

interface ReviewsWidgetProps {
    reviews: Review[];
    rating?: number | null;
    totalRatings?: number;
    googleMapsUrl?: string;
    isLoading?: boolean;
}

const ReviewsWidget: React.FC<ReviewsWidgetProps> = ({
    reviews,
    rating,
    totalRatings = 0,
    googleMapsUrl,
    isLoading = false,
}) => {
    if (isLoading) {
        return (
            <div className={styles.widgetContainer}>
                <div className={styles.header}>
                    <div className={styles.skeletonTitle}></div>
                </div>
                <div className={styles.reviewsList}>
                    {[1, 2, 3].map((i) => (
                        <div key={i} className={styles.reviewCardSkeleton}>
                            <div className={styles.skeletonAvatar}></div>
                            <div className={styles.skeletonContent}>
                                <div className={styles.skeletonLine}></div>
                                <div className={styles.skeletonLineShort}></div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (!reviews || reviews.length === 0) {
        return (
            <div className={styles.widgetContainer}>
                <div className={styles.header}>
                    <h4 className={styles.title}>
                        <LuStar className={styles.titleIcon} />
                        Reviews
                    </h4>
                </div>
                <div className={styles.emptyState}>
                    <p>No reviews available for this location</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.widgetContainer}>
            {/* Header with overall rating */}
            <div className={styles.header}>
                <div className={styles.titleRow}>
                    <h4 className={styles.title}>
                        <LuStar className={styles.titleIcon} />
                        Reviews
                    </h4>
                    {googleMapsUrl && (
                        <a
                            href={googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.mapsLink}
                        >
                            <LuExternalLink size={14} />
                            View on Maps
                        </a>
                    )}
                </div>
                
                {rating && (
                    <div className={styles.overallRating}>
                        <span className={styles.ratingNumber}>{rating.toFixed(1)}</span>
                        <div className={styles.ratingDetails}>
                            <StarRating rating={Math.round(rating)} size={16} />
                            <span className={styles.totalRatings}>
                                {totalRatings.toLocaleString()} reviews
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Reviews list */}
            <div className={styles.reviewsList}>
                {reviews.slice(0, 3).map((review, index) => (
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
                                        <LuUser size={16} />
                                    </div>
                                )}
                                <div className={styles.authorDetails}>
                                    <span className={styles.authorName}>{review.author_name}</span>
                                    <span className={styles.reviewTime}>{review.relative_time}</span>
                                </div>
                            </div>
                            <StarRating rating={review.rating} />
                        </div>
                        <p className={styles.reviewText}>
                            {review.text.length > 150
                                ? `${review.text.substring(0, 150)}...`
                                : review.text}
                        </p>
                    </div>
                ))}
            </div>

            {reviews.length > 3 && (
                <div className={styles.showMore}>
                    <span>+{reviews.length - 3} more reviews</span>
                </div>
            )}
        </div>
    );
};

export default ReviewsWidget;


