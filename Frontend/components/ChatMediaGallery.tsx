'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { apiFetch } from '@/lib/http';
import { LuImage, LuMapPin, LuVideo } from 'react-icons/lu';

interface MediaItem {
    id: string;
    type: 'image' | 'map' | 'location' | 'video' | 'embed';
    url?: string;
    caption?: string;
    location?: string;
    coordinates?: {
        lat: number;
        lng: number;
    };
    messageIndex: number;
    timestamp: string;
}

interface MediaGroup {
    messageIndex: number;
    items: MediaItem[];
    timestamp: string;
    userInput?: string;
}

interface ChatMediaGalleryProps {
    chatSessionId: number;
    className?: string;
    scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}

export default function ChatMediaGallery({ chatSessionId, className = '', scrollContainerRef }: ChatMediaGalleryProps) {
    const [mediaGroups, setMediaGroups] = useState<MediaGroup[]>([]);
    const [loading, setLoading] = useState(true);
    const previousMediaCount = useRef(0);

    const fetchMedia = useCallback(async () => {
        if (!chatSessionId || chatSessionId === 0) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const response = await apiFetch(`/api/chats/${chatSessionId}/messages`, {
                method: 'GET',
            });

            if (response.ok) {
                const messages = await response.json();
                const groups: MediaGroup[] = [];

                // Group media by message
                messages.forEach((msg: any, msgIndex: number) => {
                    if (msg.structured_content?.blocks) {
                        const mediaItems: MediaItem[] = [];
                        
                        msg.structured_content.blocks.forEach((block: any, blockIndex: number) => {
                            if (block.type === 'image') {
                                mediaItems.push({
                                    id: `msg-${msgIndex}-block-${blockIndex}`,
                                    type: 'image',
                                    url: block.content,
                                    caption: block.metadata?.caption || block.metadata?.alt || '',
                                    messageIndex: msgIndex,
                                    timestamp: msg.created_at || msg.timestamp || '',
                                });
                            } else if (block.type === 'location' || block.type === 'map') {
                                mediaItems.push({
                                    id: `msg-${msgIndex}-block-${blockIndex}`,
                                    type: 'map',
                                    location: block.metadata?.name || block.content,
                                    coordinates: block.metadata?.coordinates,
                                    messageIndex: msgIndex,
                                    timestamp: msg.created_at || msg.timestamp || '',
                                });
                            } else if (block.type === 'video' || block.type === 'embed') {
                                mediaItems.push({
                                    id: `msg-${msgIndex}-block-${blockIndex}`,
                                    type: block.type === 'video' ? 'video' : 'embed',
                                    url: block.content,
                                    caption: block.metadata?.caption || '',
                                    messageIndex: msgIndex,
                                    timestamp: msg.created_at || msg.timestamp || '',
                                });
                            }
                        });

                        if (mediaItems.length > 0) {
                            // Find the user message that preceded this AI response
                            let userInput = '';
                            for (let i = msgIndex - 1; i >= 0; i--) {
                                if (messages[i]?.role === 'user') {
                                    userInput = messages[i].content || '';
                                    break;
                                }
                            }

                            groups.push({
                                messageIndex: msgIndex,
                                items: mediaItems,
                                timestamp: msg.created_at || msg.timestamp || '',
                                userInput: userInput,
                            });
                        }
                    }
                });

                setMediaGroups(groups);
            }
        } catch (error) {
            console.error('Error fetching media:', error);
        } finally {
            setLoading(false);
        }
    }, [chatSessionId]);

    useEffect(() => {
        fetchMedia();
    }, [fetchMedia]);

    // Listen for new chat messages to refresh media
    useEffect(() => {
        const handleMessageAdded = (event: CustomEvent) => {
            if (event.detail?.chatSessionId === chatSessionId) {
                fetchMedia();
            }
        };

        window.addEventListener('chatMessageAdded', handleMessageAdded as EventListener);
        return () => {
            window.removeEventListener('chatMessageAdded', handleMessageAdded as EventListener);
        };
    }, [chatSessionId, fetchMedia]);

    // Auto-scroll to bottom when new media arrives
    useEffect(() => {
        if (scrollContainerRef?.current && mediaGroups.length > 0) {
            const hasNewMedia = mediaGroups.length > previousMediaCount.current;
            
            if (hasNewMedia || previousMediaCount.current === 0) {
                // Scroll to bottom to show newest content
                setTimeout(() => {
                    if (scrollContainerRef.current) {
                        scrollContainerRef.current.scrollTo({
                            top: scrollContainerRef.current.scrollHeight,
                            behavior: hasNewMedia && previousMediaCount.current !== 0 ? 'smooth' : 'auto'
                        });
                    }
                }, previousMediaCount.current === 0 ? 200 : 100); // Longer delay for initial load
            }
            
            previousMediaCount.current = mediaGroups.length;
        }
    }, [mediaGroups, scrollContainerRef]);

    if (loading) {
        return (
            <div className={`${className} flex items-center justify-center py-8`}>
                <span className="loading loading-spinner loading-md"></span>
            </div>
        );
    }

    if (mediaGroups.length === 0) {
        return null; // Don't render anything if there's no media
    }

    const handleMapClick = (item: MediaItem) => {
        if (item.coordinates) {
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${item.coordinates.lat},${item.coordinates.lng}`;
            window.open(mapsUrl, '_blank');
        } else if (item.location) {
            const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.location)}`;
            window.open(searchUrl, '_blank');
        }
    };

    const handleImageClick = (url: string) => {
        window.open(url, '_blank');
    };

    // Generate a relatable title from user input
    const generateTitle = (userInput: string | undefined): string => {
        if (!userInput || userInput.trim() === '') {
            return 'Media Gallery';
        }
        
        // Truncate and clean up the user input for a title
        const cleaned = userInput.trim();
        const maxLength = 60;
        
        if (cleaned.length <= maxLength) {
            return cleaned;
        }
        
        // Try to truncate at a word boundary
        const truncated = cleaned.substring(0, maxLength);
        const lastSpace = truncated.lastIndexOf(' ');
        
        if (lastSpace > maxLength * 0.7) {
            return truncated.substring(0, lastSpace) + '...';
        }
        
        return truncated + '...';
    };

    return (
        <div className={`${className} mt-8 pb-8`}>
            {/* Bottom-anchored layout - newest content at bottom */}
            <div className="flex flex-col gap-12">
                {mediaGroups.map((group, groupIndex) => (
                    <div key={groupIndex} className="space-y-4">
                        {/* Dynamic title from user input */}
                        <div className="flex items-center gap-5">
                            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                                {generateTitle(group.userInput)}
                            </h2>
                            <div className="flex-1 h-px bg-linear-to-r from-gray-300 via-gray-200 to-transparent dark:from-gray-700 dark:via-gray-800"></div>
                        </div>
                        
                        {/* Google Images style gallery - fixed height, natural aspect ratios */}
                        <div className="flex flex-wrap gap-6">
                            {group.items.map((item) => (
                                <div
                                    key={item.id}
                                    className="relative group cursor-pointer break-inside-avoid rounded-lg overflow-hidden hover:shadow-xl hover:scale-[1.02] transition-all duration-300"
                                >
                                    {item.type === 'image' && item.url ? (
                                        <div
                                            onClick={() => handleImageClick(item.url!)}
                                            className="relative w-full"
                                        >
                                            <img
                                                src={item.url}
                                                alt={item.caption || 'Image'}
                                                className="w-full h-[200px] rounded-lg"
                                                loading="lazy"
                                            />
                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center rounded-lg">
                                                <LuImage className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" />
                                            </div>
                                            {item.caption && (
                                                <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/80 via-black/60 to-transparent p-3 rounded-b-lg">
                                                    <p className="text-white text-xs font-medium line-clamp-2">{item.caption}</p>
                                                </div>
                                            )}
                                        </div>
                                    ) : item.type === 'video' && item.url ? (
                                        <div
                                            onClick={() => handleImageClick(item.url!)}
                                            className="relative w-full"
                                        >
                                            <video
                                                src={item.url}
                                                className="w-full h-[200px] rounded-lg object-cover"
                                                controls={false}
                                            />
                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center rounded-lg">
                                                <LuVideo className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" />
                                            </div>
                                            {item.caption && (
                                                <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/80 via-black/60 to-transparent p-3 rounded-b-lg">
                                                    <p className="text-white text-xs font-medium line-clamp-2">{item.caption}</p>
                                                </div>
                                            )}
                                        </div>
                                    ) : item.type === 'embed' && item.url ? (
                                        <div
                                            onClick={() => handleImageClick(item.url!)}
                                            className="relative w-full h-[200px] bg-gray-50 dark:bg-gray-950 flex items-center justify-center rounded-lg"
                                        >
                                            <div className="text-center">
                                                <LuMapPin className="w-10 h-10 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
                                                <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                                                    Embedded Content
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div
                                            onClick={() => handleMapClick(item)}
                                            className="relative w-full h-[200px] bg-linear-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 flex items-center justify-center rounded-lg"
                                        >
                                            <div className="text-center">
                                                <LuMapPin className="w-10 h-10 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
                                                <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 line-clamp-2">
                                                    {item.location || 'Location'}
                                                </p>
                                                {item.coordinates && (
                                                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                                        {item.coordinates.lat.toFixed(4)}, {item.coordinates.lng.toFixed(4)}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors rounded-lg" />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}