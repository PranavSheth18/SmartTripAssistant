'use client';
import React from 'react';
import { LuStar } from 'react-icons/lu';
import styles from './StarRating.module.css';

interface StarRatingProps {
    rating: number;
    size?: number;
    showCount?: boolean;
    totalRatings?: number;
    className?: string;
}

export const StarRating: React.FC<StarRatingProps> = ({ 
    rating, 
    size = 14, 
    showCount = false,
    totalRatings,
    className = '' 
}) => {
    const roundedRating = Math.round(rating);
    
    return (
        <div className={`${styles.starRating} ${className}`}>
            {[1, 2, 3, 4, 5].map((star) => (
                <LuStar
                    key={star}
                    size={size}
                    className={star <= roundedRating ? styles.starFilled : styles.starEmpty}
                    fill={star <= roundedRating ? 'currentColor' : 'none'}
                />
            ))}
            {showCount && totalRatings !== undefined && (
                <span className={styles.ratingCount}>
                    ({totalRatings.toLocaleString()} {totalRatings === 1 ? 'Review' : 'Reviews'})
                </span>
            )}
        </div>
    );
};

export default StarRating;


