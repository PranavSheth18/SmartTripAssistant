'use client';
import { apiFetch } from '@/lib/http';
import { useEffect, useState, useRef } from 'react';
import { LuArrowUp, LuMessageSquare } from 'react-icons/lu';
import StructuredContentRenderer from './StructuredContentRenderer';
import ItineraryRenderer from './ItineraryRenderer';
import MarkdownRenderer from './MarkdownRenderer';
import { ChatBoxSkeleton } from './SkeletonLoader';

interface TripData {
    initial_location_query: string;
    number_of_days: number;
    location?: string;
    itinerary?: any;
    starting_from?: string;
}

interface ChatBoxProps {
    searchedLocation: string;
    chatSessionId: number;
    trip?: TripData;
    onTripUpdate?: () => void;
}

interface ChatMessage {
    role: string;
    content: string;
    structured_content?: any;
    metadata?: any;
}



export default function ChatBox({ searchedLocation, chatSessionId, trip, onTripUpdate }: ChatBoxProps) {
    const [messages, setMessages] = useState<ChatMessage[]>([
        { 
            role: 'ai', 
            content: 'Hello! How can I help you today? I am a travel assistant. I can help you with your trip planning, itinerary, attractions, restaurants, and anything else you need.',
            structured_content: null
        }
    ]);
    const [isLoading, setIsLoading] = useState(false);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [loadingMessage, setLoadingMessage] = useState(0);
    const loadingTimeoutsRef = useRef<NodeJS.Timeout[]>([]);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const [shouldAutoScroll, setShouldAutoScroll] = useState(false);
    const isActivelyChatting = useRef(false);
    const previousMessageCount = useRef(0);
    const hasInitiallyScrolled = useRef(false);
    const hasUserSentMessage = useRef(false);
    
    const fetchMessages = async () => {
        if (chatSessionId) {
            try {
                const response = await apiFetch(`/api/chats/${chatSessionId}/messages`, {
                    method: 'GET',
                });
                if (response.ok) {
                    const data = await response.json();
                    const transformedMessages = data.map((msg: any) => ({
                        role: msg.role || (msg.sender === 'gemini' || msg.sender === 'assistant' ? 'ai' : 'user'),
                        content: msg.content || msg.message_text || '',
                        structured_content: msg.structured_content || null,
                        metadata: msg.metadata || null
                    }));
                    
                    if (trip) {
                        const destination = trip.initial_location_query || searchedLocation;
                        const days = trip.number_of_days || 3;
                        const initialMessage = `I want to plan a trip to ${destination} ${trip.starting_from ? `from ${trip.starting_from}` : ''} for ${days} day${days !== 1 ? 's' : ''}. Please help me design a detailed travel itinerary.`;
                        
                        const allMessages = [
                            { role: 'user', content: initialMessage, structured_content: null },
                            ...transformedMessages
                        ];
                        
                        // Check if there are any real user messages (not just the auto-generated one)
                        const hasRealUserMessages = transformedMessages.some((msg: any) => 
                            msg.role === 'user' && !msg.content.includes('I want to plan a trip to')
                        );
                        
                        if (hasRealUserMessages) {
                            hasUserSentMessage.current = true;
                            setShouldAutoScroll(true);
                        }
                        
                        setMessages(allMessages);
                    } else {
                        // Check if there are any user messages in the fetched messages
                        const hasUserMessages = transformedMessages.some((msg: any) => msg.role === 'user');
                        if (hasUserMessages) {
                            hasUserSentMessage.current = true;
                            setShouldAutoScroll(true);
                        }
                        setMessages(transformedMessages);
                    }
                }
            } finally {
                // Small delay for smooth transition
                setTimeout(() => {
                    setIsInitialLoading(false);
                }, 300);
            }
        } else {
            setIsInitialLoading(false);
        }
    };
    
    useEffect(() => {
        fetchMessages();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chatSessionId]);
    
    // Check if user has sent any messages (excluding auto-generated trip messages)
    useEffect(() => {
        const hasUserMessage = messages.some(msg => {
            if (msg.role === 'user') {
                const isAutoGenerated = msg.content.includes('I want to plan a trip to');
                return !isAutoGenerated;
            }
            return false;
        });
        
        if (hasUserMessage && !hasUserSentMessage.current) {
            hasUserSentMessage.current = true;
            // Switch to bottom-anchored scrolling once user sends a message
            setShouldAutoScroll(true);
        }
    }, [messages]);

    useEffect(() => {
        if (messagesContainerRef.current && messages.length > 0) {
            const hasNewMessage = messages.length > previousMessageCount.current;
            
            if (!hasInitiallyScrolled.current) {
                // Initially, scroll to top if no user messages, otherwise scroll to bottom
                setTimeout(() => {
                    if (messagesContainerRef.current) {
                        if (hasUserSentMessage.current) {
                            // User has sent messages, anchor to bottom
                            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
                        } else {
                            // No user messages yet, anchor to top
                            messagesContainerRef.current.scrollTop = 0;
                        }
                        hasInitiallyScrolled.current = true;
                    }
                }, 100);
            }
            else if (hasUserSentMessage.current) {
                // User has sent messages, use bottom-anchored behavior
                if (isActivelyChatting.current && hasNewMessage) {
                    messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
                } 
                else if (shouldAutoScroll && hasNewMessage) {
                    messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
                }
            }
            
            previousMessageCount.current = messages.length;
        }
    }, [messages, shouldAutoScroll]);
    
    const handleScroll = () => {
        if (messagesContainerRef.current) {
            const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
            const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
            setShouldAutoScroll(isAtBottom);
        }
    };

    const [input, setInput] = useState('');

    const loadingMessages = [
        'Analyzing your request',
        'Checking for your preferences',
        'Getting latest data'
    ];

    useEffect(() => {
        if (isLoading) {
            setLoadingMessage(0);
            loadingTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
            loadingTimeoutsRef.current = [];
            
            const timeout1 = setTimeout(() => {
                setLoadingMessage(1);
            }, 1800);
            
            const timeout2 = setTimeout(() => {
                setLoadingMessage(2);
            }, 3600);
            
            loadingTimeoutsRef.current = [timeout1, timeout2];
            
            return () => {
                loadingTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
                loadingTimeoutsRef.current = [];
            };
        } else {
            loadingTimeoutsRef.current.forEach(timeout => clearTimeout(timeout));
            loadingTimeoutsRef.current = [];
            setLoadingMessage(0);
        }
    }, [isLoading]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);
        if (input.trim()) {
            isActivelyChatting.current = true;
            hasUserSentMessage.current = true;
            setShouldAutoScroll(true);
            
            setMessages([...messages, { role: 'user', content: input, structured_content: null }]);
            const userInput = input;
            setInput('');

            if (chatSessionId && chatSessionId !== 0) {
                try {
                    const response = await apiFetch(`/api/chats/${chatSessionId}/messages/`, {
                        method: 'POST',
                        body: JSON.stringify({ message: userInput }),
                    });

                    if (response.ok) {
                        const data = await response.json();
                        setMessages((prev) => [...prev, { 
                            role: 'ai', 
                            content: data.assistant_message.message_text,
                            structured_content: data.assistant_message.structured_content || null
                        }]);
                        
                        if (data.trip && onTripUpdate) {
                            onTripUpdate();
                        }
                    } else {
                        setMessages((prev) => [...prev, { role: 'ai', content: 'Sorry, I encountered an error. Please try again later.', structured_content: null }]);
                    }
                } catch (error) {
                    console.error('Error sending message:', error);
                    setMessages((prev) => [...prev, { role: 'ai', content: 'Sorry, I encountered an error. Please try again later.', structured_content: null }]);
                } finally {
                    setIsLoading(false);
                    setTimeout(() => {
                        isActivelyChatting.current = false;
                    }, 500);
                }
            } else {
                setTimeout(() => {
                    setMessages((prev) => [...prev, { role: 'ai', content: 'Please start a trip first to enable chat functionality.', structured_content: null }]);
                    setIsLoading(false);
                    isActivelyChatting.current = false;
                }, 1000);
            }
        }
    };

    // Show skeleton while initially loading
    if (isInitialLoading) {
        return <ChatBoxSkeleton />;
    }

    return (
        <div className="flex flex-col h-full">
            {/* Messages container with scrolling - anchored to bottom */}
            <div 
                ref={messagesContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-hide mb-4 pr-2" 
                style={{ maxHeight: 'calc(100vh - 180px)' }}
            >
                <div className="space-y-4">
                    {messages.map((message, index) => (
                        <div key={index} className={`mb-6 ${message.role === 'user' ? 'flex justify-end' : ''}`}>
                            {/* Text Content */}
                            <div className={`chat ${message.role === 'user' && 'chat-end'}`}>
                                <div className={`chat-bubble rounded-xl rounded-ee-none max-w-none ${message.role === 'user' ? 'bg-primary/90 text-white' : 'p-0 bg-transparent'}`}>
                                    {message.role === 'user' ? (
                                        <span className="block">{message.content}</span>
                                    ) : (
                                        (() => {
                                            // Check if this is the second message (AI response after trip creation)
                                            // and if trip.itinerary exists, render it
                                            // Account for the prepended initial user message
                                            const isSecondMessage = index === 1; // Second message (after initial user message)
                                            
                                            if (isSecondMessage && trip?.itinerary) {
                                                // Check if itinerary has the correct structure (full JSON format)
                                                const itineraryData = trip.itinerary;
                                                if (itineraryData && itineraryData.trip_overview && itineraryData.daily_itinerary) {
                                                    return <ItineraryRenderer itineraryData={itineraryData} />;
                                                }
                                            }
                                            
                                            // Check if this is an itinerary response from chat messages
                                            const metadataItinerary = message.metadata?.itinerary;
                                            const structuredItinerary = message.structured_content?.itinerary;
                                            const directItinerary = message.structured_content?.trip_overview && message.structured_content?.daily_itinerary;
                                            
                                            const isItinerary = metadataItinerary || structuredItinerary || directItinerary || 
                                                (message.structured_content?.content_type === 'itinerary');
                                            
                                            if (isItinerary) {
                                                // Extract itinerary data - prioritize metadata.itinerary
                                                const itineraryData = metadataItinerary || structuredItinerary || 
                                                    (directItinerary ? message.structured_content : null);
                                                
                                                if (itineraryData && itineraryData.trip_overview && itineraryData.daily_itinerary) {
                                                    return <ItineraryRenderer itineraryData={itineraryData} />;
                                                }
                                            }
                                            
                                            // Check if structured_content has blocks (regular structured content)
                                            if (message.structured_content && message.structured_content.blocks) {
                                                return (
                                                    <StructuredContentRenderer
                                                        structuredContent={message.structured_content}
                                                        onImageClick={() => {}}
                                                        onLocationClick={() => {}}
                                                    />
                                                );
                                            }
                                            
                                            // Use MarkdownRenderer for plain text (handles formatting)
                                            return <MarkdownRenderer content={message.content} className="prose dark:prose-invert max-w-none" />;
                                        })()
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex mt-2 items-center">
                            <span className="loading loading-md loading-ball bg-primary"></span> 
                            <span className="text-sm skeleton skeleton-text">
                                {loadingMessages[loadingMessage]}...
                            </span>
                        </div>
                    )}
                </div>
            </div>
            
            {/* Input form fixed at bottom */}
            <form onSubmit={handleSubmit} className="mt-auto">
                <div className="relative">
                    <LuMessageSquare className="size-5 absolute left-3 top-[50%] translate-y-[-50%] text-gray-600 dark:text-gray-400 z-10" />
                    <input 
                        type="text" 
                        className="input w-full min-h-13 h-13 rounded-full p-5 ps-10 pe-16 text-md" 
                        placeholder={`Ask anything about ${searchedLocation}`} 
                        name="location" 
                        id="locationInput" 
                        value={input} 
                        disabled={isLoading}
                        onChange={(e) => setInput(e.target.value)}
                    />
                    <button 
                        type="submit" 
                        className={`btn btn-circle border-black/80 dark:border-white rounded-full absolute right-2 top-[50%] translate-y-[-50%] my-auto bg-black/80 hover:bg-black dark:bg-white/80 text-white dark:text-black dark:hover:bg-white z-10 ${isLoading ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <span className="loading loading-spinner loading-sm"></span>
                        ) : (
                            <LuArrowUp className="size-5" />
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}