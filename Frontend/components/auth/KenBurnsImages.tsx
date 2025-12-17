'use client';
import { useState, useEffect } from 'react';

const KenBurnsGallery = () => {
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    const images = [
        'https://images.unsplash.com/photo-1564507592333-c60657eea523',
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4',
        'https://images.unsplash.com/photo-1548013146-72479768bada',
        'https://images.unsplash.com/photo-1512453979798-5ea266f8880c'
    ];

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentImageIndex((prevIndex) => 
                prevIndex === images.length - 1 ? 0 : prevIndex + 1
            );
        }, 3000); // Change image every 3 seconds

        return () => clearInterval(interval);
    }, [images.length]);

    return (
        <div className="relative w-full h-full overflow-hidden">
            {/* Ken Burns Effect Images */}
            {images.map((imageSrc, index) => (
                <div
                    key={index}
                    className={`absolute inset-0 transition-opacity duration-1500 ease-in-out ${
                        index === currentImageIndex ? 'opacity-100' : 'opacity-0'
                    }`}
                >
                    <div 
                        className={`w-full h-full bg-cover bg-center bg-no-repeat transition-opacity duration-1000 ease-in-out ${
                            index === currentImageIndex ? 'ken-burns-zoom opacity-100' : 'opacity-0'
                        }`}
                        style={{ 
                            backgroundImage: `url(${imageSrc})`
                        }}
                    />
                    {/* Subtle overlay for better contrast */}
                    <div className="absolute inset-0 bg-black/10 transition-opacity duration-1500 ease-in-out"></div>
                </div>
            ))}
            
            <style jsx global>{`
                @keyframes kenBurnsZoom {
                    0% {
                        transform: scale(1) translate(0, 0);
                    }
                    100% {
                        transform: scale(1.1) translate(2px, 1px);
                    }
                }
                .ken-burns-zoom {
                    animation: kenBurnsZoom 4s ease-out forwards;
                }
            `}</style>
        </div>
    );
};

export default KenBurnsGallery;