'use client';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from './ThemeToggle';
import { ProfileButton } from './ProfileButton';
import Image from 'next/image';
import Link from 'next/link';
import Favicon from '../public/favicon.png';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/http';
import ChatHistory from './ChatHistory';
import { TbRouteSquare } from 'react-icons/tb';

interface User {
    id: number;
    username: string;
    email: string;
    full_name: string;
}

interface ConditionalLayoutProps {
    children: React.ReactNode;
    isLoggedIn?: boolean; // optional: if omitted, we'll detect via API
}

export function ConditionalLayout({ children, isLoggedIn: isLoggedInProp }: ConditionalLayoutProps) {
    const pathname = usePathname();
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [isLoggedIn, setIsLoggedIn] = useState<boolean>(!!isLoggedInProp);
    const [isDrawerOpen, setIsDrawerOpen] = useState(true); // Open by default

    // Load drawer state from localStorage on mount
    useEffect(() => {
        const savedDrawerState = localStorage.getItem('drawerOpen');
        if (savedDrawerState !== null) {
            setIsDrawerOpen(savedDrawerState === 'true');
        }
    }, []);

    useEffect(() => {
        let ignore = false;
        async function checkAuth() {
            if (typeof isLoggedInProp === 'boolean') {
                setIsLoggedIn(isLoggedInProp);
                return;
            }
            try {
                const res = await apiFetch('/api/auth/me/', { method: 'GET' });
                if (!ignore) {
                    setIsLoggedIn(res.ok);
                    const data = await res.json();
                    setCurrentUser(data);
                }
            } catch (e) {
                if (!ignore) {
                    setIsLoggedIn(false);
                }
            }
        }
        checkAuth();
        return () => { ignore = true; };
    }, [isLoggedInProp]);

    const isAuthPage = pathname.startsWith('/auth/');

    if (isAuthPage) {
        return (
            <div className="min-h-screen">
                {children}
            </div>
        );
    }

    return (
        <>
            {isLoggedIn ? (
                <div></div>
            ) : (
                <div className="flex gap-2 fixed top-3 right-4 translate-y-[-3] z-50">
                    <Link href="/auth/login" className="btn bg-black/80 hover:bg-black dark:bg-white/80 hover:dark:bg-white border-black/80 dark:border-white text-white dark:text-black rounded-full">Login</Link>
                    <Link href="/auth/signup" className="btn btn-outline hover:dark:bg-black hover:dark:border-black rounded-full">Signup</Link>
                </div>
            )}
            <div className="drawer-wrap h-screen">
                <div className="drawer drawer-open h-full overflow-hidden">
                    <input 
                        id="my-drawer-4" 
                        type="checkbox" 
                        className="drawer-toggle" 
                        checked={isDrawerOpen}
                        onChange={(e) => {
                            setIsDrawerOpen(e.target.checked);
                            localStorage.setItem('drawerOpen', e.target.checked.toString());
                        }}
                    />
                    <div className="drawer-content overflow-y-auto">
                        {children}
                    </div>

                    <div className="drawer-side is-drawer-close:overflow-visible p-4 pe-0 h-full">
                        <label htmlFor="my-drawer-4" aria-label="close sidebar" className="drawer-overlay"></label>
                        <div className="is-drawer-close:w-15 is-drawer-open:w-64 bg-gray-200 dark:bg-gray-950 flex flex-col items-center is-drawer-open:items-start rounded-2xl is-drawer-open:overflow-hidden h-full">
                            <div className="flex items-center justify-center px-4 pt-4 is-drawer-open:pb-2">
                                <Link href="/"><Image src={Favicon} alt="Logo" width={40} height={40} className="dark:filter dark:invert" /></Link>
                            </div>
                            <ul className="menu w-full">
                                <li>
                                    <a href="/" className="is-drawer-close:tooltip is-drawer-close:tooltip-right" data-tip="New Chat">
                                        <TbRouteSquare className="inline-block size-5 my-1.5" />
                                        <span className="is-drawer-close:hidden">New Trip</span>
                                    </a>
                                </li>
                            </ul>

                            {isLoggedIn && <ChatHistory className="is-drawer-close:hidden is-drawer-open:block w-full overflow-y-auto scrollbar-hide" />}

                            <div className='sticky bottom-0 bg-gray-200 dark:bg-gray-950 z-10 pt-4 is-drawer-open:ps-4 mt-auto w-full rounded-b-2xl'>
                                <div className="is-drawer-open:block is-drawer-close:hidden">
                                    <ProfileButton
                                        isLoggedIn={isLoggedIn}
                                        userName={currentUser?.full_name}
                                        userEmail={currentUser?.email}
                                        userInitials={currentUser?.full_name?.charAt(0)}
                                        isExpanded={true}
                                    />
                                </div>
                                <div className="m-2 is-drawer-open:ms-0 flex flex-col is-drawer-open:flex-row-reverse is-drawer-open:justify-end is-drawer-close:mt-auto">
                                    <div className="is-drawer-close:tooltip is-drawer-close:tooltip-right flex items-center justify-center is-drawer-open:hidden" data-tip="Profile">
                                        <ProfileButton
                                            isLoggedIn={isLoggedIn}
                                            userName={currentUser?.full_name}
                                            userEmail={currentUser?.email}
                                            userInitials={currentUser?.full_name?.charAt(0)}
                                        />
                                    </div>

                                    <div className="is-drawer-close:tooltip is-drawer-close:tooltip-right flex items-center justify-center" data-tip="Switch Theme">
                                        <ThemeToggle />
                                    </div>

                                    <div className="is-drawer-close:tooltip is-drawer-close:tooltip-right flex items-center justify-center" data-tip="Open">
                                        <label htmlFor="my-drawer-4" className="btn btn-ghost btn-circle drawer-button is-drawer-open:rotate-y-180">
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2" fill="none" stroke="currentColor" className="inline-block size-5 my-1.5"><path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"></path><path d="M9 4v16"></path><path d="M14 10l2 2l-2 2"></path></svg>
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
