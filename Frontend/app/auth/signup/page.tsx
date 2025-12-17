'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import Image from 'next/image';
import Logo from '@/public/logo.png';
import { apiFetch } from '@/lib/http';

const SignupPage = () => {
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const router = useRouter();

    const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const formData = new FormData(e.target as HTMLFormElement);
        const formDataObj = Object.fromEntries(formData.entries());
        // Map to backend's expected payload keys
        const payload = {
            full_name: (formDataObj as any).fullName as string,
            username: (formDataObj as any).username as string,
            email: (formDataObj as any).email as string,
            password: (formDataObj as any).password as string,
            confirm_password: (formDataObj as any).confirmPassword as string,
        };

        // Check if passwords match
        if (formDataObj.password !== formDataObj.confirmPassword) {
            setError('Passwords do not match');
            setLoading(false);
            return;
        }

        try {
            const response = await apiFetch('/api/auth/signup/', {
                method: 'POST',
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (response.ok) {
                // Redirect to login page or dashboard
                router.push('/auth/login?message=Registration successful. Please login.');
            } else {
                // Surface common validation errors from backend
                if (data?.username?.[0]) setError(data.username[0]);
                else if (data?.email?.[0]) setError(data.email[0]);
                else if (data?.confirm_password?.[0]) setError(data.confirm_password[0]);
                else if (data?.password?.[0]) setError(data.password[0]);
                else setError(data.error || 'Registration failed');
                setLoading(false);
            }
        } catch (err) {
            console.error('Registration error:', err);
            setError('An unexpected error occurred');
            setLoading(false);
        }
    };

    const handleShowPassword = (e: React.MouseEvent<HTMLSpanElement>) => {
        e.preventDefault();
        setShowPassword(!showPassword);
    };

    const handleShowConfirmPassword = (e: React.MouseEvent<HTMLSpanElement>) => {
        e.preventDefault();
        setShowConfirmPassword(!showConfirmPassword);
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
                <h2 className="text-3xl font-bold mb-2">Create Account</h2>
                <p className="text-base-content/70">Join us and start planning your perfect trips</p>
            </div>

            {/* Professional Tabs */}
            <div className="relative mb-8">
                <div className="flex bg-base-200 rounded-xl p-1">
                    <div className="flex-1 relative">
                        <Link
                            href="/auth/login"
                            className="w-full text-center py-3 px-4 text-sm font-medium text-base-content/70 hover:text-base-content transition-all duration-300 ease-in-out block"
                        >
                            Sign In
                        </Link>
                    </div>
                    <div className="flex-1 relative">
                    <button className="w-full py-3 px-4 text-sm font-medium text-primary bg-white dark:bg-black/30 rounded-lg shadow-sm transition-all duration-300 ease-in-out">
                            Sign Up
                        </button>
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

            {/* Signup Form */}
            <form onSubmit={handleSignup} className="space-y-6">
                {/* Full Name Field */}
                <div className="form-control w-full">
                    <label className="floating-label">
                        <span>Full Name</span>
                        <div className="input input-bordered validator flex items-center gap-3 h-13 w-full">
                            <svg className="h-5 w-5 opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                            </svg>
                            <input
                                type="text"
                                name="fullName"
                                className="grow"
                                placeholder="Enter your full name"
                                required
                                minLength={3}
                                autoComplete="name"
                            />
                        </div>
                        <div className="validator-hint hidden mt-1">Invalid full name</div>
                    </label>
                </div>

                {/* Username Field */}
                <div className="form-control w-full">
                    <label className="floating-label">
                        <span>Username</span>
                        <div className="input input-bordered validator flex items-center gap-3 h-13 w-full">
                            <svg className="h-5 w-5 opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                            </svg>
                            <input
                                type="text"
                                name="username"
                                className="grow"
                                minLength={3}
                                placeholder="Enter your username"
                                required
                                autoComplete="username"
                            />
                        </div>
                        <div className="validator-hint hidden mt-1">Invalid username</div>
                    </label>
                </div>

                {/* Email Field */}
                <div className="form-control w-full">
                    <label className="floating-label">
                        <span>Email Address</span>
                        <div className="input input-bordered validator flex items-center gap-3 h-13 w-full">
                            <svg className="h-5 w-5 opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                                <polyline points="22,6 12,13 2,6" />
                            </svg>
                            <input
                                type="email"
                                name="email"
                                className="grow"
                                placeholder="Enter your email address"
                                required
                                autoComplete="email"
                                pattern="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$"
                            />
                        </div>
                        <div className="validator-hint hidden mt-1 text-error">Invalid email address</div>
                    </label>
                </div>

                {/* Password Field */}
                <div className="form-control w-full">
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
                                placeholder="Create a password"
                                required
                                minLength={8}
                                autoComplete="new-password"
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
                        <div className="validator-hint hidden mt-1 text-error">Invalid password, must be at least 8 characters</div>
                    </label>
                </div>

                {/* Confirm Password Field */}
                <div className="form-control w-full">
                    <label className="floating-label">
                        <span>Confirm Password</span>
                        <div className="input input-bordered validator flex items-center gap-3 h-13 w-full">
                            <svg className="h-5 w-5 opacity-50" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                name="confirmPassword"
                                className="grow"
                                placeholder="Confirm your password"
                                required
                                autoComplete="new-password"
                                minLength={8}
                            />
                            <button
                                type="button"
                                onClick={handleShowConfirmPassword}
                                className="btn btn-ghost btn-sm p-1 hover:bg-transparent"
                            >
                                {showConfirmPassword ?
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
                        <div className="validator-hint hidden mt-1 text-error">Passwords do not match</div>
                    </label>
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
                            Creating Account...
                        </>
                    ) : (
                        'Create Account'
                    )}
                </button>
            </form>

            {/* Login Link */}
            <div className="mt-4 text-center">
                <p className="text-sm text-base-content/70">
                    Already have an account?{' '}
                    <Link href="/auth/login" className="link link-primary">
                        Sign in here
                    </Link>
                </p>
            </div>

            {/* Footer Text */}
            <div className="mt-5 text-center">
                <p className="text-sm text-base-content/70">
                    Join us to plan your perfect trips.
                    Create your account to access personalized recommendations, save your favorite destinations,
                    and discover amazing places around world.
                </p>
            </div>
        </div>
    );
};

export default SignupPage;