'use client';
import { useState } from 'react';
import styles from './LikeButton.module.css';
import Tooltip from './Tooltip';
import { LuHeart } from 'react-icons/lu';

interface LikeButtonProps {
    isLiked?: boolean;
    onLike?: () => void;
    className?: string;
}

const LikeButton: React.FC<LikeButtonProps> = ({ isLiked = false, onLike, className = '' }) => {
    const [liked, setLiked] = useState(isLiked);
    const [animating, setAnimating] = useState(false);

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setAnimating(true);
        setLiked(!liked);
        
        if (onLike) {
            onLike();
        }

        // Reset animation state after animation completes
        setTimeout(() => {
            setAnimating(false);
        }, 600);
    };

    return (
        <div className={`${styles.likeButtonWrapper} ${className}`}>
            <Tooltip text="Add to your trip" position="top">
                <button
                    onClick={handleClick}
                    className={`${styles.likeButton} ${liked ? styles.liked : ''} ${animating ? styles.animating : ''}`}
                    aria-label="Add to your trip"
                >
                    <LuHeart
                        className={styles.heartIcon}
                        size={22}
                        fill={liked ? 'currentColor' : 'none'}
                    />
                    {animating && (
                        <>
                            <div className={styles.ripple}></div>
                            <div className={styles.ripple} style={{ animationDelay: '0.1s' }}></div>
                            <div className={styles.ripple} style={{ animationDelay: '0.2s' }}></div>
                        </>
                    )}
                </button>
            </Tooltip>
        </div>
    );
};

export default LikeButton;


