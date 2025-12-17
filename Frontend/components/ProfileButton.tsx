'use client';
import Link from 'next/link';
import { useState } from 'react';
import { LuUser, LuLogOut, LuUserPlus, LuLogIn } from "react-icons/lu";

interface ProfileButtonProps {
    isLoggedIn?: boolean;
    userEmail?: string;
    userImage?: string;
    userName?: string;
    userInitials?: string;
    isExpanded?: boolean;
}

export function ProfileButton({
    isLoggedIn = false,
    userEmail,
    userImage,
    userName = "Guest User",
    userInitials = "G",
    isExpanded = false
}: ProfileButtonProps) {
    const [isOpen, setIsOpen] = useState(false);

    const handleProfileClick = () => {
        setIsOpen(!isOpen);
    };

    return (
        <div className="relative">
            {isExpanded ? (
                // Expanded mode - full width profile card
                <button
                    onClick={handleProfileClick}
                    className="w-full cursor-pointer bg-gray-300/80 dark:bg-gray-700/80 rounded-s-lg p-3 hover:bg-gray-400/40 dark:hover:bg-gray-600/80 transition-colors"
                    aria-label={isLoggedIn ? "Profile Menu" : "Login"}
                >
                    <div className="flex items-center gap-3">
                        {isLoggedIn && userImage ? (
                            <img
                                src={userImage}
                                alt={userName}
                                className="w-10 h-10 rounded-full object-cover"
                            />
                        ) : (
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold ${isLoggedIn
                                ? 'bg-primary text-primary-content'
                                : 'bg-base-300 text-base-content'
                                }`}>
                                {isLoggedIn ? userInitials : <LuUser className="size-5" />}
                            </div>
                        )}
                        <div className="flex-1 min-w-0 text-left">
                            {isLoggedIn && (
                                <>
                                    <p className="text-sm font-medium truncate">{userName}</p>
                                    <p className="text-xs text-base-content/70 truncate">{userEmail}</p>
                                </>
                            )}
                            {!isLoggedIn && (
                                <p className="text-sm font-medium truncate">Login to your account</p>
                            )}
                        </div>
                    </div>
                </button>
            ) : (
                // Compact mode - circular button
                <button
                    onClick={handleProfileClick}
                    className="btn btn-ghost btn-circle"
                    aria-label={isLoggedIn ? "Profile Menu" : "Login"}
                >
                    {isLoggedIn && userImage ? (
                        // Show user image if logged in and image provided
                        <img
                            src={userImage}
                            alt={userName}
                            className="w-6 h-6 rounded-full object-cover"
                        />
                    ) : (
                        // Show initials or default avatar
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${isLoggedIn
                            ? 'bg-primary text-primary-content'
                            : 'bg-base-300 text-base-content'
                            }`}>
                            {isLoggedIn ? userInitials : <LuUser className="inline-block size-5 my-1.5" />}
                        </div>
                    )}
                </button>
            )}

            {/* Profile dropdown menu - only show when logged in and open */}
            {isLoggedIn && isOpen && (
                <div className={`absolute bottom-full overflow-hidden left-0 mb-2 w-56 bg-white dark:bg-black rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 z-50`}>
                    <div className="p-4 border-b border-gray-200 dark:border-gray-800">
                        <p className="text-base font-semibold text-gray-900 dark:text-gray-100">{userName}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{userEmail}</p>
                    </div>
                    <div className="py-0">
                        <button className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/45 transition-colors">
                            Profile Settings
                        </button>
                        <button className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/70 transition-colors">
                            Account
                        </button>
                        <button className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/70 transition-colors">
                            Preferences
                        </button>
                        <hr className="my-0 border-gray-100 dark:border-gray-800" />
                        <Link href="/auth/logout" onClick={() => setIsOpen(false)} className="block w-full text-left px-4 py-3 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/45 transition-colors">
                            <span className="flex items-center gap-2"><LuLogOut className="inline-block size-4 my-1.5" /> Sign Out</span>
                        </Link>
                    </div>
                </div>
            )}
            {!isLoggedIn && isOpen && (
                <div className={`absolute bottom-full overflow-hidden left-0 mb-2 w-56 bg-white dark:bg-black rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 z-50`}>
                    <div className="p-4 border-b border-gray-200 dark:border-gray-800">
                        <p className="text-base font-semibold text-gray-900 dark:text-gray-100">Welcome to YSTA</p>
                    </div>
                    <div className="py-0">
                        <button className="w-full text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/70 transition-colors">
                            <Link href="/auth/login" className="w-full flex items-center gap-2 px-4 py-3"><LuLogIn className="inline-block size-4" /> Login</Link>
                        </button>
                        <button className="w-full text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/70 transition-colors">
                            <Link href="/auth/signup" className="w-full flex items-center gap-2 px-4 py-3"><LuUserPlus className="inline-block size-4" /> Signup</Link>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
