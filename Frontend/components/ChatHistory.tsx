'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/http';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { LuClock5, LuEllipsis, LuTrash2, LuPencil, LuX } from 'react-icons/lu';

interface ChatSession {
    id: number;
    title: string;
    trip: number | null;
    created_at: string;
    last_activity_at: string;
    messages_count: number;
}

interface ChatHistoryProps {
    className?: string;
}

export default function ChatHistory({ className }: ChatHistoryProps) {
    const [chatHistory, setChatHistory] = useState<ChatSession[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedChat, setSelectedChat] = useState<ChatSession | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [dialogPosition, setDialogPosition] = useState<{ top: number; left: number } | null>(null);
    const params = useParams();
    const pathname = usePathname();
    const router = useRouter();

    // Determine active trip ID from URL
    const currentTripId = params?.id ? Number(params.id) : null;

    useEffect(() => {
        const fetchChatHistory = async () => {
            try {
                setLoading(true);
                const response = await apiFetch('/api/chats/');

                if (response.ok) {
                    const data = await response.json();
                    setChatHistory(data);
                    setError(null);
                } else {
                    const errorData = await response.json().catch(() => ({}));
                    setError(errorData.detail || 'Failed to fetch chat history');
                }
            } catch (err) {
                setError('Error connecting to the server');
                console.error('Error fetching chat history:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchChatHistory();

        const handleChatCreated = () => {
            fetchChatHistory();
        };
        window.addEventListener('chatCreated', handleChatCreated);

        const handleChatUpdated = () => {
            fetchChatHistory();
        };
        window.addEventListener('chatUpdated', handleChatUpdated);

        return () => {
            window.removeEventListener('chatCreated', handleChatCreated);
            window.removeEventListener('chatUpdated', handleChatUpdated);
        };
    }, [pathname]);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(date);
    };

    const getMonthYear = (dateString: string) => {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('en-US', {
            month: 'long',
            year: 'numeric'
        }).format(date);
    };

    const groupChatsByMonth = (chats: ChatSession[]) => {
        // Sort chats by last_activity_at (most recent first)
        const sortedChats = [...chats].sort((a, b) => 
            new Date(b.last_activity_at).getTime() - new Date(a.last_activity_at).getTime()
        );

        // Group by month-year
        const grouped: { [key: string]: ChatSession[] } = {};
        sortedChats.forEach(chat => {
            const monthYear = getMonthYear(chat.last_activity_at);
            if (!grouped[monthYear]) {
                grouped[monthYear] = [];
            }
            grouped[monthYear].push(chat);
        });

        return grouped;
    };

    const groupedChats = groupChatsByMonth(chatHistory);

    const handleOpenDialog = (chat: ChatSession, e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        e.stopPropagation();
        const button = e.currentTarget;
        const rect = button.getBoundingClientRect();
        
        // Position dialog above the button, aligned to the right edge (similar to ProfileButton pattern)
        // Dialog width is 224px (w-56 = 14rem = 224px)
        setDialogPosition({
            top: rect.bottom + 95,
            left: rect.right - 224, // Align right edge of dialog to right edge of button
        });
        setSelectedChat(chat);
        setIsDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setIsDialogOpen(false);
        setSelectedChat(null);
        setDialogPosition(null);
    };

    const handleDeleteChat = async () => {
        if (!selectedChat) return;
        
        setIsDeleting(true);
        try {
            const response = await apiFetch(`/api/chats/${selectedChat.id}/`, {
                method: 'DELETE',
            });

            if (response.ok) {
                // Remove from local state
                setChatHistory(prev => prev.filter(c => c.id !== selectedChat.id));
                
                // If we're on the deleted chat's page, redirect to home
                if (currentTripId === selectedChat.id) {
                    router.push('/');
                }
                
                // Close dialog
                handleCloseDialog();
            } else {
                const errorData = await response.json().catch(() => ({}));
                alert(errorData.detail || 'Failed to delete chat');
            }
        } catch (err) {
            console.error('Error deleting chat:', err);
            alert('An error occurred while deleting the chat');
        } finally {
            setIsDeleting(false);
        }
    };

    const handleRenameChat = () => {
        // Placeholder - just close the dialog for now
        // TODO: Implement rename functionality
        handleCloseDialog();
    };

    if (loading) {
        return (
            <div className="p-4">
                <div className="flex flex-col gap-3 animate-pulse">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="bg-base-200 dark:bg-gray-700 h-16 rounded-lg"></div>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-4">
                <div className="alert alert-error">
                    <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{error}</span>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className={`p-4 pt-0 ${className}`}>
                <h2 className="text-md font-semibold pb-4 text-gray-800 dark:text-gray-200 sticky top-0 bg-gray-200 dark:bg-gray-950 z-999">
                    Recent Trip Plans
                </h2>
                
                {chatHistory.length === 0 ? (
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                        No trip plans yet. Create your first trip to get started!
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {Object.entries(groupedChats).map(([monthYear, chats]) => (
                        <div key={monthYear}>
                            <h3 className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 border-b border-gray-300 dark:border-gray-700 pb-2">
                                {monthYear}
                            </h3>
                            <div className="flex flex-col">
                                {chats.map((chat) => {
                                    const isActive = chat.id === currentTripId;
                                    return (
                                        <div key={chat.id} className="relative group">
                                            <a
                                                href={`/trips/${chat.id}`}
                                                title={`View ${chat.title}`}
                                                className={`font-medium ${isActive ? 'text-primary dark:text-primary-content' : ''}`}
                                            >
                                                <div
                                                    className={`relative p-3 rounded-lg transition-all duration-300 cursor-pointer
                                                    ${isActive
                                                            ? 'bg-base-200/70 dark:bg-gray-700/70 font-medium'
                                                            : 'hover:bg-base-200/80 dark:hover:bg-gray-800/70'
                                                        }
                                                    before:absolute before:inset-0 before:rounded-lg before:transition-opacity before:duration-300
                                                    ${isActive
                                                            ? 'before:bg-primary/10 dark:before:bg-primary/10 before:opacity-100'
                                                            : 'before:bg-transparent before:opacity-0 hover:before:opacity-30'
                                                        }
                                                `}
                                                >
                                                    <div className="flex gap-5 justify-between items-center relative z-10 text-sm">
                                                        <span className="line-clamp-1">{chat.title}</span>
                                                        {isActive && (
                                                            <span className="inline-block w-2 h-2 bg-primary rounded-full"></span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs flex items-center justify-between gap-2 text-gray-500 dark:text-gray-400 mt-1 relative z-10">
                                                        <div className="flex items-center gap-1">
                                                            <LuClock5 className="inline-block size-3" /> 
                                                            <span>{formatDate(chat.last_activity_at)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </a>
                                            
                                            <button
                                                type="button"
                                                className="absolute right-2 bottom-2 p-1.5 py-0.5 rounded-md border border-gray-300 dark:border-gray-600 hover:bg-base-300 dark:hover:bg-gray-700 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity z-20"
                                                onClick={(e) => handleOpenDialog(chat, e)}
                                            >
                                                <LuEllipsis className="size-4 text-gray-600 dark:text-gray-400" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                    </div>
                )}
            </div>

            {/* DaisyUI Dialog - Similar to ProfileButton pattern, positioned near button */}
            {isDialogOpen && dialogPosition && (
                <>
                    {/* Backdrop */}
                    <div 
                        className="fixed inset-0 z-40 bg-transparent"
                        onClick={handleCloseDialog}
                    />
                    {/* Dialog positioned near the button */}
                    <div 
                        className="fixed z-50 w-56 bg-white dark:bg-black rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden"
                        style={{
                            top: `${dialogPosition.top - 10}px`, // 10px above the button
                            left: `${dialogPosition.left}px`,
                            transform: 'translateY(-100%)', // Position above the button
                        }}
                    >

                        {/* Menu Items - Similar to ProfileButton */}
                        <div className="py-0">
                            <button
                                className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/45 transition-colors flex items-center gap-2"
                                onClick={handleRenameChat}
                            >
                                <LuPencil className="inline-block size-4" />
                                Rename
                            </button>
                            <hr className="my-0 border-gray-100 dark:border-gray-800" />
                            <button
                                className="w-full text-left px-4 py-3 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/45 transition-colors flex items-center gap-2"
                                onClick={handleDeleteChat}
                                disabled={isDeleting}
                            >
                                <LuTrash2 className="inline-block size-4" />
                                {isDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </>
            )}
        </>
    );
}