'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/http';

const LogoutPage = () => {
    const [status, setStatus] = useState('Logging out...');

    useEffect(() => {
        const performLogout = async () => {
            try {
                const response = await apiFetch('/api/auth/logout/', {
                    method: 'POST',
                });

                if (response.ok) {
                    setStatus('Logout successful. Redirecting...');
                } else {
                    setStatus('Logout failed. Redirecting to login...');
                }
            } catch (error) {
                console.error('Logout error:', error);
                setStatus('An error occurred. Redirecting to login...');
            } finally {
                setTimeout(() => {
                    window.location.href = '/auth/login';
                }, 500);
            }
        };

        performLogout();
    }, []);

    return (
        <div className="flex flex-col items-center justify-center min-h-[50vh] p-4">
            <div className="text-center">
                <div className="loading loading-spinner loading-lg mb-4"></div>
                <h1 className="text-2xl font-bold mb-2">{status}</h1>
                <p className="text-base-content/70">You will be redirected automatically.</p>
            </div>
        </div>
    );
};

export default LogoutPage;