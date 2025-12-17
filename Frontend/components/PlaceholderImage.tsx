'use client';
import React from 'react';

interface PlaceholderImageProps {
    text: string;
    width?: number;
    height?: number;
    className?: string;
    style?: React.CSSProperties;
}

/**
 * Generates a placeholder image with initials/name
 * Uses SVG to create a colored background with text
 */
export const generatePlaceholderUrl = (
    text: string,
    width: number = 400,
    height: number = 400
): string => {
    // Extract initials (first 2 characters, uppercase)
    const initials = text
        .split(' ')
        .map(word => word[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();

    // Generate a color based on the text (deterministic)
    const hash = text.split('').reduce((acc, char) => {
        return char.charCodeAt(0) + ((acc << 5) - acc);
    }, 0);

    // Use a nice color palette
    const colors = [
        { bg: '#667eea', text: '#ffffff' }, // Purple
        { bg: '#f093fb', text: '#ffffff' }, // Pink
        { bg: '#4facfe', text: '#ffffff' }, // Blue
        { bg: '#43e97b', text: '#ffffff' }, // Green
        { bg: '#fa709a', text: '#ffffff' }, // Rose
        { bg: '#fee140', text: '#000000' }, // Yellow
        { bg: '#30cfd0', text: '#ffffff' }, // Cyan
        { bg: '#a8edea', text: '#000000' }, // Light cyan
        { bg: '#ff9a9e', text: '#ffffff' }, // Coral
        { bg: '#fecfef', text: '#000000' }, // Light pink
    ];

    const colorIndex = Math.abs(hash) % colors.length;
    const { bg, text: textColor } = colors[colorIndex];

    // Create SVG data URL
    const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="${bg}"/>
        <text 
            x="50%" 
            y="50%" 
            font-family="system-ui, -apple-system, sans-serif" 
            font-size="${Math.min(width, height) * 0.3}" 
            font-weight="bold" 
            fill="${textColor}" 
            text-anchor="middle" 
            dominant-baseline="central"
        >${initials}</text>
    </svg>`.trim();

    return `data:image/svg+xml;base64,${btoa(svg)}`;
};

/**
 * React component that renders a placeholder image
 */
const PlaceholderImage: React.FC<PlaceholderImageProps> = ({
    text,
    width = 400,
    height = 400,
    className = '',
    style = {},
}) => {
    const placeholderUrl = generatePlaceholderUrl(text, width, height);

    return (
        <img
            src={placeholderUrl}
            alt={text}
            width={width}
            height={height}
            className={className}
            style={style}
        />
    );
};

export default PlaceholderImage;