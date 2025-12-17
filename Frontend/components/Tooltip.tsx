'use client';
import React, { useState, useRef, useEffect } from 'react';
import styles from './Tooltip.module.css';

interface TooltipProps {
    text: string;
    children: React.ReactNode;
    position?: 'top' | 'bottom' | 'left' | 'right';
    delay?: number;
    className?: string;
}

const Tooltip: React.FC<TooltipProps> = ({
    text,
    children,
    position = 'top',
    delay = 0,
    className = '',
}) => {
    const [isVisible, setIsVisible] = useState(false);
    const [showTooltip, setShowTooltip] = useState(false);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    const handleMouseEnter = () => {
        if (delay > 0) {
            timeoutRef.current = setTimeout(() => {
                setIsVisible(true);
                setShowTooltip(true);
            }, delay);
        } else {
            setIsVisible(true);
            setShowTooltip(true);
        }
    };

    const handleMouseLeave = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
        setIsVisible(false);
        setShowTooltip(false);
    };

    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, []);

    return (
        <div
            className={`${styles.tooltipWrapper} ${className}`}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
        >
            {children}
            {showTooltip && (
                <div className={`${styles.tooltip} ${styles[`tooltip${position.charAt(0).toUpperCase() + position.slice(1)}`]}`}>
                    <span>{text}</span>
                    <div className={`${styles.tooltipArrow} ${styles[`arrow${position.charAt(0).toUpperCase() + position.slice(1)}`]}`}></div>
                </div>
            )}
        </div>
    );
};

export default Tooltip;

