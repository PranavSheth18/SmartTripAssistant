'use client';
import Link from 'next/link';
import React, { useState } from 'react';
import Image from 'next/image';
import Logo from '@/public/logo.png';
import { apiFetch } from '@/lib/http';

const LoginPage = () => {
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const formData = new FormData(e.target as HTMLFormElement);
        const formDataObj = Object.fromEntries(formData.entries());
        // Map to backend expected payload
        const payload = {
            username: (formDataObj as any).identifier as string,
            password: (formDataObj as any).password as string,
        };
        try {
            const response = await apiFetch('/api/auth/login/', {
                method: 'POST',
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (response.ok) {
                // Successful login -> go home (or wherever you prefer)
                window.location.href = '/';
            } else {
                setError(data.error || 'Invalid username or password');
                setLoading(false);
            }
        } catch (err) {
            console.error('Login error:', err);
            setError('An unexpected error occurred');
            setLoading(false);
        }
    };

    const handleShowPassword = (e: React.MouseEvent<HTMLSpanElement>) => {
        e.preventDefault();
        setShowPassword(!showPassword);
    };

    return (
        <div className="max-w-md mx-auto w-full">
            {/* Logo */}
            <div className="flex items-center justify-center gap-3 mb-5">
                <Link href="/">
                    <Image src={Logo} alt="Logo" width={200} height={40} className="dark:filter dark:invert" />
                </Link>
            </div>

            {/* Welcome Message */}
            <div className="text-center mb-8">
                <h2 className="text-3xl font-bold mb-2">Welcome Back</h2>
                <p className="text-base-content/70">Please enter your details to login</p>
            </div>

            {/* Professional Tabs */}
            <div className="relative mb-8">
                <div className="flex bg-base-200 rounded-xl p-1">
                    <div className="flex-1 relative">
                        <button className="w-full py-3 px-4 text-sm font-medium text-primary bg-white dark:bg-black/30 rounded-lg shadow-sm transition-all duration-300 ease-in-out">
                            Sign In
                        </button>
                    </div>
                    <div className="flex-1 relative">
                        <Link
                            href="/auth/signup"
                            className="w-full text-center py-3 px-4 text-sm font-medium text-base-content/70 hover:text-base-content transition-all duration-300 ease-in-out block"
                        >
                            Sign Up
                        </Link>
                    </div>
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="alert alert-error mb-6">
                    <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{error}</span>
                </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleLogin} className="space-y-6">
                {/* Username or Email Field */}
                <div className="form-control w-full">
                    <label className="floating-label">
                        <span>Username or Email</span>
                        <div className="input input-bordered validator flex items-center gap-3 h-13 w-full">
                            <svg className="h-5 w-5 opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                            </svg>
                            <input
                                type="text"
                                name="identifier"
                                className="grow"
                                minLength={3}
                                placeholder="Username or Email"
                                required
                                autoComplete="username"
                            />
                        </div>
                        <div className="validator-hint hidden mt-1">Invalid username or email</div>
                    </label>
                </div>

                {/* Password Field */}
                <div className="form-control w-full mb-2">
                    <label className="floating-label">
                        <span>Password</span>
                        <div className="input input-bordered validator flex items-center gap-3 h-13 w-full">
                            <svg className="h-5 w-5 opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                className="grow"
                                placeholder="Enter your password"
                                required
                                minLength={8}
                                autoComplete="current-password"
                            />
                            <button
                                type="button"
                                onClick={handleShowPassword}
                                className="btn btn-ghost btn-sm p-1 hover:bg-transparent"
                            >
                                {showPassword ?
                                    <svg className="h-4 w-4 opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                                        <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                                        <line x1="2" x2="22" y1="2" y2="22" />
                                    </svg> :
                                    <svg className="h-4 w-4 opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                }
                            </button>
                        </div>
                        <div className="validator-hint hidden mt-1 text-error">Invalid password</div>
                    </label>
                </div>

                {/* Forgot Password Link */}
                <div className="text-right">
                    <Link href="/auth/forgot-password" className="link link-primary text-sm">
                        Forgot Password?
                    </Link>
                </div>

                {/* Submit Button */}
                <button
                    type="submit"
                    className="btn btn-primary btn-lg w-full"
                    disabled={loading}
                >
                    {loading ? (
                        <>
                            <span className="loading loading-spinner loading-sm"></span>
                            Signing In...
                        </>
                    ) : (
                        'Continue'
                    )}
                </button>
            </form>

            {/* Footer Text */}
            <div className="mt-8 text-center">
                <p className="text-sm text-base-content/70">
                    Join the millions of smart travelers who trust us to plan their perfect trips.
                    Sign in to access your personalized dashboard, track your travel history,
                    and discover amazing destinations around the world.
                </p>
            </div>
        </div>
    );
};

export default LoginPage;