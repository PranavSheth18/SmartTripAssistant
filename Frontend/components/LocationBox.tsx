"use client";
import Image from "next/image";
import { LuArrowUp, LuMapPin } from "react-icons/lu";
import { useState } from "react";
import { apiFetch } from "@/lib/http";
import { useRouter } from "next/navigation";

interface LocationBoxProps {
    className?: string;
}

interface ChatSession {
    id: number;
    title: string;
    trip: number | null;
    created_at: string;
    last_activity_at: string;
    messages_count: number;
}

export default function LocationBox({ className }: LocationBoxProps) {
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();
    const createTripFromLocation = async (location: string) => {
        setIsLoading(true);
        try {
            const response = await apiFetch('/api/trips/create-from-location/', {
                method: 'POST',
                body: JSON.stringify({
                    location: location,
                    trip_name: `Trip to ${location}`
                })
            });

            const data = await response.json();

            if (response.ok) {
                const tripData = data.chat_session as ChatSession;
                // Dispatch custom event to refresh chat history
                window.dispatchEvent(new CustomEvent('chatCreated', { detail: tripData }));
                router.push(`/trips/${tripData.id}`);
            } else {
                console.error('Failed to create trip:', data);
                alert('Failed to create trip. Please try again.');
            }
        } catch (error) {
            console.error('Error creating trip:', error);
            alert('An error occurred while creating your trip. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleLocationSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const location = formData.get('location') as string;

        if (location.trim()) {
            createTripFromLocation(location);
        }
    };

    const handleLocationClick = (e: React.MouseEvent<HTMLButtonElement>, location: string) => {
        e.preventDefault();
        const locationInput = document.getElementById('locationInput') as HTMLInputElement;
        const locationPopularButtons = document.getElementsByClassName('location-popular-buttons')[0] as HTMLDivElement;
        locationPopularButtons.style.display = 'none';
        locationInput.value = location;

        createTripFromLocation(location);
    };
    return (
        <div className={`flex flex-col items-center justify-center ${className}`}>
            <Image src="/logo.png" alt="Logo" width={220} height={75} className="mb-3 dark:filter dark:invert" />
            <h1 className="text-3xl font-bold mb-8">Find your next destination</h1>
            <form id="location-form" onSubmit={handleLocationSubmit}>
                <fieldset className="fieldset">
                    <div className="relative">
                        <LuMapPin className="size-5 absolute left-3 top-[50%] translate-y-[-50%] text-gray-600 dark:text-gray-400 z-10" />
                        <input
                            type="text"
                            className="input w-150 min-h-13 h-13 rounded-full p-2 ps-10 pe-16 text-md"
                            placeholder="Search for a location. Enter city, country, or famous landmark."
                            name="location"
                            id="locationInput"
                            disabled={isLoading}
                        />
                        <button
                            className="btn btn-circle border-black/80 dark:border-white rounded-full absolute right-2 top-[50%] translate-y-[-50%] my-auto bg-black/80 hover:bg-black dark:bg-white/80 text-white dark:text-black dark:hover:bg-white z-10"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <span className="loading loading-spinner loading-sm"></span>
                            ) : (
                                <LuArrowUp className="size-5" />
                            )}
                        </button>
                    </div>
                    <div className="location-popular-buttons flex items-center justify-center gap-3 mt-3">
                        <button className="btn btn-sm border-gray-300 dark:border-gray-700 bg-transparent rounded-full" onClick={(e) => handleLocationClick(e, 'New York')} disabled={isLoading}>New York</button>
                        <button className="btn btn-sm border-gray-300 dark:border-gray-700 bg-transparent rounded-full" onClick={(e) => handleLocationClick(e, 'London')} disabled={isLoading}>London</button>
                        <button className="btn btn-sm border-gray-300 dark:border-gray-700 bg-transparent rounded-full" onClick={(e) => handleLocationClick(e, 'Paris')} disabled={isLoading}>Paris</button>
                        <button className="btn btn-sm border-gray-300 dark:border-gray-700 bg-transparent rounded-full" onClick={(e) => handleLocationClick(e, 'Tokyo')} disabled={isLoading}>Tokyo</button>
                    </div>
                </fieldset>
            </form>
        </div>
    );
}