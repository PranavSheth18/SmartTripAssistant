"use client";
import React, { useState, useEffect, useRef } from 'react';
import { LuMapPin, LuCalendar, LuChevronDown, LuX, LuSearch } from 'react-icons/lu';
import { BsStars } from "react-icons/bs";
import Image from 'next/image';
import DateRangeCalendar from './DateRangeCalendar';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/http';

// Popular destinations with images
const POPULAR_DESTINATIONS = [
    { id: 'osaka', name: 'Osaka', image: 'https://images.unsplash.com/photo-1576678927484-cc907957088c?w=400&h=300&fit=crop' },
    { id: 'las-vegas', name: 'Las Vegas', image: 'https://images.unsplash.com/photo-1581351721010-8cf859cb14a4?w=400&h=300&fit=crop' },
    { id: 'bangkok', name: 'Bangkok', image: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=400&h=300&fit=crop' },
    { id: 'melbourne', name: 'Melbourne', image: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=400&h=300&fit=crop' },
    { id: 'shanghai', name: 'Shanghai', image: 'https://images.unsplash.com/photo-1508804185872-d7badad00f7d?w=400&h=300&fit=crop' },
    { id: 'beijing', name: 'Beijing', image: 'https://images.unsplash.com/photo-1508804185872-d7badad00f7d?w=400&h=300&fit=crop' },
    { id: 'paris', name: 'Paris', image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400&h=300&fit=crop' },
    { id: 'tokyo', name: 'Tokyo', image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=400&h=300&fit=crop' },
    { id: 'london', name: 'London', image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=400&h=300&fit=crop' },
    { id: 'new-york', name: 'New York', image: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=400&h=300&fit=crop' },
];

const MONTHS = [
    'December', 'January', 'February', 'March', 'April',
    'May', 'June', 'July', 'August', 'September',
    'October', 'November'
];

interface SelectedDestination {
    id: string;
    name: string;
    image: string;
}

interface FormPayload {
    tripId: number;
    locations: string[];
    onLoading: () => void;
}

const GenerateTripForm = ({ tripId, locations, onLoading }: FormPayload) => {
    const router = useRouter();

    const [startingFrom, setStartingFrom] = useState('');
    const [startingFromInput, setStartingFromInput] = useState('');
    const [autocompleteSuggestions, setAutocompleteSuggestions] = useState<any[]>([]);
    const [showAutocomplete, setShowAutocomplete] = useState(false);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

    // Destinations state
    const [selectedDestinations, setSelectedDestinations] = useState<SelectedDestination[]>([]);
    const [showDestinationsDropdown, setShowDestinationsDropdown] = useState(false);
    const [destinationInput, setDestinationInput] = useState('');
    const [destinationAutocompleteSuggestions, setDestinationAutocompleteSuggestions] = useState<any[]>([]);
    const [showDestinationAutocomplete, setShowDestinationAutocomplete] = useState(false);

    const [durationMode, setDurationMode] = useState<'date' | 'flexible'>('flexible');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [selectedDays, setSelectedDays] = useState<number | null>(null);
    const [additionalDays, setAdditionalDays] = useState('');
    const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
    const [showDurationModal, setShowDurationModal] = useState(false);
    const [showStartingFromDropdown, setShowStartingFromDropdown] = useState(false);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);
    const startingFromRef = useRef<HTMLDivElement>(null);
    const destinationsRef = useRef<HTMLDivElement>(null);

    // Load recent searches and cached location on mount (no geolocation request)
    useEffect(() => {
        const saved = localStorage.getItem('recentSearches');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (parsed && Array.isArray(parsed) && parsed.length > 0) {
                    setRecentSearches(parsed);
                    // Use first recent search immediately
                    setStartingFrom(parsed[0]);
                    setStartingFromInput(parsed[0]);
                }
            } catch (e) {
                console.error('Error parsing recent searches:', e);
            }
        }

        // Load cached location (but don't request new geolocation)
        const cachedLocationStr = localStorage.getItem('cachedLocation');
        if (cachedLocationStr) {
            try {
                const cachedLocation = JSON.parse(cachedLocationStr);
                const cacheAge = Date.now() - (cachedLocation.timestamp || 0);
                const maxCacheAge = 24 * 60 * 60 * 1000;
                if (cachedLocation.city && cacheAge < maxCacheAge) {
                    setUserLocation({ lat: cachedLocation.lat, lng: cachedLocation.lng });
                }
            } catch (e) {
                console.error('Error parsing cached location:', e);
            }
        }
    }, []);

    // Function to geocode location (called on user interaction)
    const geocodeLocation = async (latitude: number, longitude: number) => {
        try {
            const response = await fetch(`/api/places/geocode?lat=${latitude}&lng=${longitude}`);
            if (response.ok) {
                const data = await response.json();
                if (data.city) {
                    const cityName = data.city;
                    setStartingFrom(cityName);
                    setStartingFromInput(cityName);
                    saveToRecentSearches(cityName);
                    localStorage.setItem('cachedLocation', JSON.stringify({
                        lat: latitude,
                        lng: longitude,
                        city: cityName,
                        timestamp: Date.now()
                    }));
                    return true;
                }
            }
        } catch (error) {
            console.error('Error geocoding location:', error);
        }
        return false;
    };

    const requestUserLocation = () => {
        if (!navigator.geolocation) {
            return;
        }

        const cachedLocationStr = localStorage.getItem('cachedLocation');
        let cachedLocation = null;
        if (cachedLocationStr) {
            try {
                cachedLocation = JSON.parse(cachedLocationStr);
                const cacheAge = Date.now() - (cachedLocation.timestamp || 0);
                const maxCacheAge = 8 * 60 * 1000;
                if (cachedLocation.city && cacheAge < maxCacheAge) {
                    // Use cached location if recent
                    setUserLocation({ lat: cachedLocation.lat, lng: cachedLocation.lng });
                    setStartingFrom(cachedLocation.city);
                    setStartingFromInput(cachedLocation.city);
                    // Update recent searches order - move to top
                    saveToRecentSearches(cachedLocation.city);
                    return;
                }
            } catch (e) {
                console.error('Error parsing cached location:', e);
            }
        }

        // Geolocation options: use cached position if available (within 5 minutes), timeout after 10 seconds
        const geoOptions = {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 8 * 60 * 1000
        };

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                setUserLocation({ lat: latitude, lng: longitude });
                
                // Check if location changed significantly (more than ~1km)
                const hasLocationChanged = !cachedLocation || 
                    Math.abs(cachedLocation.lat - latitude) > 0.01 || 
                    Math.abs(cachedLocation.lng - longitude) > 0.01;
                
                if (hasLocationChanged) {
                    await geocodeLocation(latitude, longitude);
                } else if (cachedLocation?.city) {
                    // Location hasn't changed, use cached city
                    setStartingFrom(cachedLocation.city);
                    setStartingFromInput(cachedLocation.city);
                    // Update recent searches order - move to top
                    saveToRecentSearches(cachedLocation.city);
                }
            },
            (error) => {
                // Handle different error types gracefully
                // Error codes: 1=PERMISSION_DENIED, 2=POSITION_UNAVAILABLE, 3=TIMEOUT
                // These are common and expected, so we'll silently handle
                if (error.code !== 1 && error.code !== 2 && error.code !== 3) {
                    console.debug('Geolocation error:', error.message);
                }
            },
            geoOptions
        );
    };

    const handleStartingFromInput = async (value: string) => {
        setStartingFromInput(value);
        if (value.length > 2) {
            try {
                const locationParam = userLocation ? `${userLocation.lat},${userLocation.lng}` : '';
                const response = await fetch(`/api/places/autocomplete?input=${encodeURIComponent(value)}${locationParam ? `&location=${locationParam}` : ''}`);
                if (response.ok) {
                    const data = await response.json();
                    setAutocompleteSuggestions(data.predictions || []);
                    setShowAutocomplete(true);
                }
            } catch (error) {
                console.error('Error fetching autocomplete:', error);
            }
        } else {
            setAutocompleteSuggestions([]);
            setShowAutocomplete(false);
        }
    };

    const handleSelectAutocomplete = (prediction: any) => {
        const cityName = prediction.structured_formatting?.main_text || prediction.description;
        setStartingFrom(cityName);
        setStartingFromInput(cityName);
        setShowAutocomplete(false);
        setShowStartingFromDropdown(false);
        saveToRecentSearches(cityName);
    };

    const handleSelectRecentSearch = (city: string) => {
        setStartingFrom(city);
        setStartingFromInput(city);
        setShowStartingFromDropdown(false);
        saveToRecentSearches(city);
    };

    const handleDestinationInput = async (value: string) => {
        setDestinationInput(value);
        if (value.length > 2) {
            try {
                const locationParam = userLocation ? `${userLocation.lat},${userLocation.lng}` : '';
                const response = await fetch(`/api/places/autocomplete?input=${encodeURIComponent(value)}${locationParam ? `&location=${locationParam}` : ''}`);
                if (response.ok) {
                    const data = await response.json();
                    setDestinationAutocompleteSuggestions(data.predictions || []);
                    setShowDestinationAutocomplete(true);
                }
            } catch (error) {
                console.error('Error fetching destination autocomplete:', error);
            }
        } else {
            setDestinationAutocompleteSuggestions([]);
            setShowDestinationAutocomplete(false);
        }
    };

    const handleSelectDestinationAutocomplete = (prediction: any) => {
        const cityName = prediction.structured_formatting?.main_text || prediction.description;
        const newDestination: SelectedDestination = {
            id: prediction.place_id || cityName.toLowerCase().replace(/\s+/g, '-'),
            name: cityName,
            image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400&h=300&fit=crop' // Default image
        };
        setSelectedDestinations(prev => {
            const exists = prev.find(d => d.id === newDestination.id);
            if (exists) {
                return prev;
            }
            return [...prev, newDestination];
        });
        setDestinationInput('');
        setShowDestinationAutocomplete(false);
    };

    const toggleDestination = (dest: SelectedDestination) => {
        setSelectedDestinations(prev => {
            const exists = prev.find(d => d.id === dest.id);
            if (exists) {
                return prev.filter(d => d.id !== dest.id);
            } else {
                return [...prev, dest];
            }
        });
        setDestinationInput('');
        setShowDestinationAutocomplete(false);
    };

    const toggleMonth = (month: string) => {
        setSelectedMonths(prev => {
            if (prev.includes(month)) {
                return prev.filter(m => m !== month);
            } else {
                return [...prev, month];
            }
        });
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (startingFromRef.current && !startingFromRef.current.contains(event.target as Node)) {
                setShowStartingFromDropdown(false);
                setShowAutocomplete(false);
            }
            if (destinationsRef.current && !destinationsRef.current.contains(event.target as Node)) {
                setShowDestinationsDropdown(false);
                setShowDestinationAutocomplete(false);
                setDestinationInput('');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const saveToRecentSearches = (city: string) => {
        const updated = [city, ...recentSearches.filter(s => s !== city)].slice(0, 5);
        setRecentSearches(updated);
        localStorage.setItem('recentSearches', JSON.stringify(updated));
    };

    const formatDateRange = () => {
        if (durationMode === 'date' && startDate && endDate) {
            return `${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`;
        } else if (durationMode === 'flexible') {
            if (selectedDays || additionalDays || selectedMonths.length > 0) {
                const parts = [];
                if (selectedDays) parts.push(`${selectedDays} day${selectedDays > 1 ? 's' : ''}`);
                if (additionalDays && parseInt(additionalDays) > 0) parts.push(`+${additionalDays} more`);
                if (selectedMonths.length > 0) parts.push(selectedMonths.slice(0, 2).join(', '));
                return parts.join(' • ');
            }
        }
        return 'Select';
    };

    const handleFormSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        
        if (selectedDestinations.length === 0) {
            alert('Please select at least one destination');
            return;
        }

        onLoading();
        try {
            const primaryDestination = selectedDestinations[0];
            const additionalDestinations = selectedDestinations.slice(1).map(dest => dest.name);
            
            // Create trip name from all destinations
            let tripName = '';
            if (selectedDestinations.length === 1) {
                tripName = `Trip to ${primaryDestination.name}`;
            } else if (selectedDestinations.length === 2) {
                tripName = `Trip to ${primaryDestination.name} and ${additionalDestinations[0]}`;
            } else {
                tripName = `Trip to ${primaryDestination.name} and ${selectedDestinations.length - 1} more`;
            }

            const payload: any = {
                location: primaryDestination.name,
                trip_name: tripName,
            };

            // Add starting_from if provided
            if (startingFrom && startingFrom.trim() !== '') {
                payload.starting_from = startingFrom;
            }

            // Add additional destinations if there are more than one
            if (additionalDestinations.length > 0) {
                payload.destinations = additionalDestinations;
            }

            // Add dates if in date mode
            if (durationMode === 'date' && startDate && endDate) {
                payload.start_date = startDate;
                payload.end_date = endDate;
            }

            // Add number_of_days if in flexible mode
            if (durationMode === 'flexible' && selectedDays) {
                payload.number_of_days = selectedDays;
            }

            const response = await apiFetch('/api/trips/create-from-location/', {
                method: 'POST',
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (response.ok && data.trip?.id) {
                // Show skeleton while redirecting
                router.push(`/trips/${data.trip.id}`);
            } else {
                console.error('Failed to create trip:', data);
                alert('Failed to create trip. Please try again.');
                onLoading();
            }
        } catch (error) {
            console.error('Error creating trip:', error);
            alert('An error occurred while creating your trip. Please try again.');
            onLoading();
        }
    };

    return (
        <div className="bg-base-300 rounded-2xl p-6 w-full">
            <h1 className="text-3xl font-bold mb-5">Find your next destination</h1>
            <form onSubmit={handleFormSubmit}>
                {/* Starting From - Side by side */}
                <div className="grid grid-cols-2 gap-6 items-end mb-5">
                    <div className="space-y-2 relative flex items-center gap-2" ref={startingFromRef}>
                        <div className="text-gray-600 dark:text-gray-400 mb-0 whitespace-nowrap">Starting from</div>
                        <button
                            type="button"
                            onClick={() => setShowStartingFromDropdown(!showStartingFromDropdown)}
                            className="w-full text-left mb-0"
                        >
                            <div className="flex items-center">
                                <span className="font-bold text-gray-900 dark:text-white">
                                    {startingFrom || 'Select city'}
                                </span>
                                <LuChevronDown className={`text-gray-500 text-xl transition-transform ms-1 ${showStartingFromDropdown ? 'rotate-180' : ''}`} />
                            </div>
                        </button>
                        
                        {showStartingFromDropdown && (
                            <div className="absolute z-50 top-6 left-0 mt-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden w-full max-w-md">
                            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                                <div className="relative">
                                    <LuSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl" />
                                    <input
                                        type="text"
                                        value={startingFromInput}
                                        onChange={(e) => handleStartingFromInput(e.target.value)}
                                        placeholder="Please enter a departure city"
                                        className="w-full pl-12 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white bg-white dark:bg-gray-900"
                                        autoFocus
                                    />
                                </div>
                                </div>
                            {showAutocomplete && autocompleteSuggestions.length > 0 ? (
                                <div className="max-h-80 overflow-y-auto">
                                    {autocompleteSuggestions.map((prediction, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => handleSelectAutocomplete(prediction)}
                                            className="w-full text-left px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-start gap-4 transition-colors"
                                        >
                                            <LuMapPin className="text-gray-400 text-xl mt-1 shrink-0" />
                                            <div className="flex-1">
                                                <div className="font-semibold text-gray-900 dark:text-white text-base">
                                                    {prediction.structured_formatting?.main_text || prediction.description}
                                                </div>
                                                {prediction.structured_formatting?.secondary_text && (
                                                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                                        {prediction.structured_formatting.secondary_text}
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-4">
                                    <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Current location / Recent searches</div>
                                    {navigator.geolocation && (
                                        <button
                                            type="button"
                                            onClick={() => requestUserLocation()}
                                            className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 rounded-lg transition-colors mb-2 border border-gray-200 dark:border-gray-600"
                                        >
                                            <LuMapPin className="text-xl text-blue-500" />
                                            <span className="flex-1 text-gray-900 dark:text-white font-medium">
                                                Use my current location
                                            </span>
                                        </button>
                                    )}
                                    {recentSearches.length > 0 ? (
                                        <div className="">
                                            {recentSearches.map((city, idx) => (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => handleSelectRecentSearch(city)}
                                                    className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3 rounded-lg transition-colors ${
                                                        city === startingFrom ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                                                    }`}
                                                >
                                                    <LuMapPin className={`text-xl ${city === startingFrom ? 'text-blue-500' : 'text-gray-400'}`} />
                                                    <span className={`flex-1 ${city === startingFrom ? 'font-semibold text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-white'}`}>
                                                        {city}
                                                    </span>
                                                    {city === startingFrom && (
                                                        <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                        </svg>
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-sm text-gray-500 dark:text-gray-400 py-2">No recent searches</div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2" ref={destinationsRef}>
                        <div className="flex gap-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                            <LuMapPin className="text-gray-500 text-xl shrink-0" />
                            <div className="flex-1">
                                <div className="text-md font-semibold text-gray-900 dark:text-white mb-2 leading-none">Heading to</div>
                                <div className="relative">
                                    <div 
                                        className="cursor-pointer min-h-[24px]"
                                        onClick={() => setShowDestinationsDropdown(!showDestinationsDropdown)}
                                    >
                                        {selectedDestinations.length > 0 ? (
                                            <div className="flex flex-wrap gap-2">
                                                {selectedDestinations.map(dest => (
                                                    <span
                                                        key={dest.id}
                                                        className="inline-flex items-center gap-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-md text-xs font-medium"
                                                    >
                                                        {dest.name}
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                toggleDestination(dest);
                                                            }}
                                                            className="hover:bg-blue-200 dark:hover:bg-blue-800 rounded-full p-0.5 transition-colors"
                                                        >
                                                            <LuX size={12} />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-sm text-gray-400 dark:text-gray-500">Country / City / Landmark</div>
                                        )}
                                    </div>
                                    {showDestinationsDropdown && (
                                        <div className="absolute z-50 left-0 top-full mt-2 w-80 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden max-h-80 overflow-y-auto">
                                            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                                                <div className="relative">
                                                    <LuSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl" />
                                                    <input
                                                        type="text"
                                                        value={destinationInput}
                                                        onChange={(e) => handleDestinationInput(e.target.value)}
                                                        placeholder="Search for a destination"
                                                        className="w-full pl-12 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-gray-900 dark:text-white bg-white dark:bg-gray-900"
                                                        autoFocus
                                                    />
                                                </div>
                                            </div>
                                            {showDestinationAutocomplete && destinationAutocompleteSuggestions.length > 0 ? (
                                                <div className="max-h-80 overflow-y-auto">
                                                    {destinationAutocompleteSuggestions.map((prediction, idx) => (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => handleSelectDestinationAutocomplete(prediction)}
                                                            className="w-full text-left px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-start gap-4 transition-colors"
                                                        >
                                                            <LuMapPin className="text-gray-400 text-xl mt-1 shrink-0" />
                                                            <div className="flex-1">
                                                                <div className="font-semibold text-gray-900 dark:text-white text-base">
                                                                    {prediction.structured_formatting?.main_text || prediction.description}
                                                                </div>
                                                                {prediction.structured_formatting?.secondary_text && (
                                                                    <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                                                        {prediction.structured_formatting.secondary_text}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div>
                                                    <div className="p-3">
                                                        <div className="text-sm font-semibold text-gray-900 dark:text-white">You might enjoy these places</div>
                                                    </div>
                                                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                                                        {POPULAR_DESTINATIONS.map(dest => {
                                                            const isSelected = selectedDestinations.some(d => d.id === dest.id);
                                                            return (
                                                                <button
                                                                    key={dest.id}
                                                                    type="button"
                                                                    onClick={() => toggleDestination(dest)}
                                                                    className={`w-full flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                                                                        isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                                                                    }`}
                                                                >
                                                                    <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0">
                                                                        <Image
                                                                            src={dest.image}
                                                                            alt={dest.name}
                                                                            fill
                                                                            className="object-cover"
                                                                        />
                                                                    </div>
                                                                    <div className="flex-1 text-left">
                                                                        <div className={`text-sm font-medium ${isSelected ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-white'}`}>
                                                                            {dest.name}
                                                                        </div>
                                                                    </div>
                                                                    {isSelected && (
                                                                        <div className="shrink-0">
                                                                            <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                                                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                                            </svg>
                                                                        </div>
                                                                    )}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Date/Duration */}
                    <div className="space-y-2 cursor-pointer">
                        <div className="flex gap-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                            <LuCalendar className="text-gray-500 text-xl shrink-0" />
                            <div className="flex-1">
                                <div className="text-md font-semibold text-gray-900 dark:text-white mb-2 leading-none">Date / Duration</div>
                                <button
                                    type="button"
                                    onClick={() => setShowDurationModal(true)}
                                    className="w-full text-left"
                                >
                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                        {formatDateRange()}
                                    </div>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Action Button */}
                <div className="pt-4">
                    <button 
                        type="submit"
                        className="cursor-pointer w-full py-3.5 px-6 rounded-xl font-semibold text-white bg-linear-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                    >
                        <BsStars className="w-5 h-5" />
                        Plan Your Trip
                    </button>
                </div>

                {/* Duration Modal */}
                {showDurationModal && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowDurationModal(false)}>
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                            {/* Mode Toggle */}
                            <div className="flex gap-2 mb-6">
                                <button
                                    type="button"
                                    onClick={() => setDurationMode('date')}
                                    className={`flex-1 py-2.5 px-4 rounded-lg font-medium transition-all ${
                                        durationMode === 'date' 
                                            ? 'bg-primary text-white' 
                                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                                    }`}
                                >
                                    Date
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDurationMode('flexible')}
                                    className={`flex-1 py-2.5 px-4 rounded-lg font-medium transition-all ${
                                        durationMode === 'flexible' 
                                            ? 'bg-primary text-white' 
                                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                                    }`}
                                >
                                    I'm flexible
                                </button>
                            </div>

                            {durationMode === 'date' ? (
                                <div className="space-y-4">
                                    <DateRangeCalendar
                                        startDate={startDate}
                                        endDate={endDate}
                                        onStartDateChange={setStartDate}
                                        onEndDateChange={setEndDate}
                                    />
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    {/* Days Selection */}
                                    <div>
                                        <div className="text-sm font-semibold mb-3 text-gray-900 dark:text-white">Days</div>
                                        <div className="grid grid-cols-5 gap-2">
                                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(day => (
                                                <button
                                                    key={day}
                                                    type="button"
                                                    onClick={() => setSelectedDays(day === selectedDays ? null : day)}
                                                    className={`py-2.5 px-3 rounded-lg border-2 transition-all text-sm font-medium ${
                                                        selectedDays === day 
                                                            ? 'bg-primary border-primary text-white' 
                                                            : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-primary dark:hover:border-primary'
                                                    }`}
                                                >
                                                    {day} {day === 1 ? 'day' : 'days'}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Months Selection */}
                                    <div>
                                        <div className="text-sm font-semibold mb-3 text-gray-900 dark:text-white">Month</div>
                                        <div className="grid grid-cols-4 gap-2">
                                            {MONTHS.map(month => (
                                                <button
                                                    key={month}
                                                    type="button"
                                                    onClick={() => toggleMonth(month)}
                                                    className={`py-2.5 px-3 rounded-lg border-2 transition-all text-sm font-medium ${
                                                        selectedMonths.includes(month) 
                                                            ? 'bg-primary border-primary text-white' 
                                                            : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-blue-300 dark:hover:border-primary'
                                                    }`}
                                                >
                                                    {month}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-end mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                                <button
                                    type="button"
                                    onClick={() => setShowDurationModal(false)}
                                    className="px-6 py-2.5 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                                >
                                    Confirm
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </form>
        </div>
    );
};

export default GenerateTripForm;
