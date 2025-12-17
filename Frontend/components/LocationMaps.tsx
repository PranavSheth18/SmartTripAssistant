'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleMap, LoadScript, InfoWindow, Polyline } from '@react-google-maps/api';
import { LocationImageItem } from './LocationImageGallery';
import LocationCard from './LocationCard';
import { searchPlace, getDirections } from '@/lib/googlePlaces';
import styles from './LocationMaps.module.css';
import './CustomLocationMaps.css';
import LocationModal from './LocationModal';
import { MapSkeleton } from './SkeletonLoader';
import { generatePlaceholderUrl } from './PlaceholderImage';

interface Activity {
    name: string;
    description: string;
    duration?: string;
    rating?: string;
    cost_estimate?: string;
    image_url?: string;
}

interface DayActivities {
    morning?: Activity[];
    afternoon?: Activity[];
    evening?: Activity[];
}

interface DayItinerary {
    day: number;
    date?: string;
    title: string;
    activities: DayActivities;
}

interface LocationMapsProps {
    items: LocationImageItem[];
    height?: string;
    defaultZoom?: number;
    className?: string;
    dailyItinerary?: DayItinerary[];
}

interface LocationWithCoords extends LocationImageItem {
    latitude: number;
    longitude: number;
}

const containerStyle = {
    width: '100%',
    height: '100%',
};

const defaultCenter = {
    lat: 20.5937,
    lng: 78.9629,
};

const GOOGLE_MAPS_LIBRARIES: ("marker" | "geometry")[] = ["marker", "geometry"];

// Stable key to prevent LoadScript from remounting on route changes
const LOAD_SCRIPT_KEY = 'google-maps-load-script';
const LocationMaps: React.FC<LocationMapsProps> = ({
    items,
    height = '500px',
    defaultZoom = 12,
    className = '',
    dailyItinerary = [],
}) => {
    const [locationsWithCoords, setLocationsWithCoords] = useState<LocationWithCoords[]>([]);
    const [hoveredLocation, setHoveredLocation] = useState<LocationWithCoords | null>(null);
    const [mapCenter, setMapCenter] = useState(defaultCenter);
    const [mapZoom, setMapZoom] = useState(defaultZoom);
    const [isLoading, setIsLoading] = useState(true);
    const [isGoogleLoaded, setIsGoogleLoaded] = useState(false);
    const [map, setMap] = useState<google.maps.Map | null>(null);
    const [routePolylines, setRoutePolylines] = useState<Array<{ 
        path: google.maps.LatLng[]; 
        color: string; 
        day: number; 
        dayTitle?: string;
        duration?: string;
        distance?: string;
        segmentIndex?: number; // To identify which segment this is
    }>>([]);
    const [showLegend, setShowLegend] = useState(true);
    const [hasZoomedIn, setHasZoomedIn] = useState(false);
    const [selectedDay, setSelectedDay] = useState<number | null>(null); // Track which day's polylines to show
    const [areRoutesLoaded, setAreRoutesLoaded] = useState(false); // Track if routes are loaded
    const [areCoordinatesLoaded, setAreCoordinatesLoaded] = useState(false); // Track if coordinates are loaded
    const [areMarkerImagesLoaded, setAreMarkerImagesLoaded] = useState(false); // Track if marker images are loaded
    const [areMarkersMounted, setAreMarkersMounted] = useState(false); // Track if markers are mounted on map
    const initialBoundsRef = useRef<google.maps.LatLngBounds | null>(null);
    
    // Check if Google Maps is already loaded (including marker and geometry libraries)
    useEffect(() => {
        const checkGoogleMapsLoaded = () => {
            if (typeof window !== 'undefined' && 
                window.google && 
                window.google.maps && 
                window.google.maps.marker &&
                window.google.maps.marker.AdvancedMarkerElement &&
                window.google.maps.geometry &&
                window.google.maps.geometry.encoding) {
                setIsGoogleLoaded(true);
                return true;
            }
            return false;
        };
        
        // Check immediately
        if (checkGoogleMapsLoaded()) {
            return;
        }
        
        // Check if script tag exists in DOM (means it's already loading/loaded)
        const scriptTag = document.querySelector('script[src*="maps.googleapis.com"]');
        if (scriptTag) {
            // Script is loading, wait for it
            const checkInterval = setInterval(() => {
                if (checkGoogleMapsLoaded()) {
                    clearInterval(checkInterval);
                }
            }, 100);
            
            // Clear after 5 seconds to avoid infinite checking
            setTimeout(() => {
                clearInterval(checkInterval);
                // Fallback: set as loaded even if check fails
                if (!window.google?.maps) {
                    console.warn('Google Maps failed to load after 5 seconds');
                }
                setIsGoogleLoaded(true);
            }, 5000);
            
            return () => clearInterval(checkInterval);
        }
    }, []);
    const [markers, setMarkers] = useState<google.maps.marker.AdvancedMarkerElement[]>([]);
    const isHoveringMarkerRef = useRef(false);
    const isHoveringInfoWindowRef = useRef(false);
    const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalLocationId, setModalLocationId] = useState<string | null>(null);
    
    useEffect(() => {
        if (items.length > 0) {
            setIsLoading(true);
            setHoveredLocation(null);
            setLocationsWithCoords([]);
            setAreCoordinatesLoaded(false);
            setAreRoutesLoaded(false);
            setAreMarkerImagesLoaded(false);
            setAreMarkersMounted(false);
        }

        let isMounted = true;

        const fetchCoordinates = async () => {
            const itemsWithCoords: LocationWithCoords[] = [];

            if (items.length === 0) {
                if (isMounted) {
                    setLocationsWithCoords([]);
                    setAreCoordinatesLoaded(true);
                }
                return;
            }

            try {
                for (const item of items) {
                    if (!isMounted) break;

                    if (item.latitude !== undefined && item.longitude !== undefined) {
                        itemsWithCoords.push(item as LocationWithCoords);
                    } else {
                        try {
                            const searchResult = await searchPlace(item.title);
                            if (searchResult?.geometry?.location) {
                                itemsWithCoords.push({
                                    ...item,
                                    latitude: searchResult.geometry.location.lat,
                                    longitude: searchResult.geometry.location.lng,
                                });
                            }
                        } catch (error) {
                            console.debug(`Failed to fetch coordinates for ${item.title}`);
                        }

                        await new Promise(resolve => setTimeout(resolve, 200));
                    }
                }

                if (isMounted) {
                    setLocationsWithCoords(itemsWithCoords);
                    setAreCoordinatesLoaded(true);
                }
            } catch (error) {
                console.error('Error fetching coordinates:', error);
                if (isMounted) {
                    setLocationsWithCoords(itemsWithCoords);
                    setAreCoordinatesLoaded(true);
                }
            }
        };

        fetchCoordinates();

        return () => {
            isMounted = false;
        };
    }, [items]);

    const handleMarkerMouseOver = useCallback((location: LocationWithCoords) => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
            hoverTimeoutRef.current = null;
        }
        isHoveringMarkerRef.current = true;
        setHoveredLocation(location);
    }, []);

    const handleMarkerMouseOut = useCallback(() => {
        isHoveringMarkerRef.current = false;

        if (modalLocationId && hoveredLocation?.id === modalLocationId) {
            return;
        }

        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }

        hoverTimeoutRef.current = setTimeout(() => {
            if (!isHoveringMarkerRef.current && !isHoveringInfoWindowRef.current && !modalLocationId) {
                setHoveredLocation(null);
            }
        }, 200);
    }, [modalLocationId, hoveredLocation]);

    const handleInfoWindowMouseEnter = useCallback(() => {
        isHoveringInfoWindowRef.current = true;
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
            hoverTimeoutRef.current = null;
        }
    }, []);

    const handleInfoWindowMouseLeave = useCallback(() => {
        isHoveringInfoWindowRef.current = false;

        if (modalLocationId && hoveredLocation?.id === modalLocationId) {
            return;
        }

        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }

        hoverTimeoutRef.current = setTimeout(() => {
            if (!isHoveringMarkerRef.current && !isHoveringInfoWindowRef.current && !modalLocationId) {
                setHoveredLocation(null);
            }
        }, 100);
    }, [modalLocationId, hoveredLocation]);

    const handleMarkerClick = useCallback((location: LocationWithCoords) => {
        setHoveredLocation(location);
        
        if (map) {
            map.panTo({
                lat: location.latitude,
                lng: location.longitude,
            });
            
            setHasZoomedIn(true);
        }
    }, [map]);

    const handleResetView = useCallback(() => {
        if (map && initialBoundsRef.current) {
            map.fitBounds(initialBoundsRef.current, {
                top: 80,
                right: 80,
                bottom: 120,
                left: 80,
            });
            setHasZoomedIn(false);
            setSelectedDay(null);
            setHoveredLocation(null);
        }
    }, [map]);

    const handleZoomToDay = useCallback((dayNumber: number) => {
        if (!map) return;
        
        const dayLocations = locationsWithCoords.filter(loc => loc.day === dayNumber);
        
        if (dayLocations.length === 0) return;
        
        setSelectedDay(dayNumber);
        
        const bounds = new google.maps.LatLngBounds();
        dayLocations.forEach(location => {
            bounds.extend({
                lat: location.latitude,
                lng: location.longitude,
            });
        });
        
        map.fitBounds(bounds, {
            top: 80,
            right: 80,
            bottom: 120,
            left: 80,
        });
        
        setTimeout(() => {
            const currentZoom = map.getZoom();
            if (dayLocations.length === 1) {
                if (currentZoom && currentZoom > 14) {
                    map.setZoom(14);
                }
            } else if (dayLocations.length === 2) {
                if (currentZoom && currentZoom > 13) {
                    map.setZoom(13);
                }
            }
        }, 100);
        
        setHasZoomedIn(true);
    }, [map, locationsWithCoords]);

    const handleOpenModal = useCallback((location: LocationWithCoords) => {
        setModalLocationId(location.id);
        setIsModalOpen(true);
        setHoveredLocation(location);
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
            hoverTimeoutRef.current = null;
        }
    }, []);

    const handleCloseModal = useCallback(() => {
        setIsModalOpen(false);
        setModalLocationId(null);
        setTimeout(() => {
            if (!isHoveringMarkerRef.current && !isHoveringInfoWindowRef.current) {
                setHoveredLocation(null);
            }
        }, 100);
    }, []);

    useEffect(() => {
        return () => {
            if (hoverTimeoutRef.current) {
                clearTimeout(hoverTimeoutRef.current);
            }
        };
    }, []);

    // Create AdvancedMarkerElement markers when map and locations are ready
    useEffect(() => {
        if (!map || !isGoogleLoaded || locationsWithCoords.length === 0) return;

        // Clean up existing markers
        markers.forEach(marker => {
            marker.map = null;
        });

        // Reset marker images loaded state
        setAreMarkerImagesLoaded(false);

        // Helper to get location sequence within its day - now from location data directly
        const getLocationSequence = (location: LocationWithCoords): { dayNumber: number; sequenceInDay: number } | null => {
            // If location has day and sequence info, use it directly
            if (location.day !== undefined && location.sequence !== undefined) {
                return { dayNumber: location.day, sequenceInDay: location.sequence };
            }
            
            // Fallback to old matching logic if needed
            if (!dailyItinerary || dailyItinerary.length === 0) return null;
            
            for (const day of dailyItinerary) {
                const activityNames: string[] = [];
                
                if (day.activities?.morning) {
                    day.activities.morning.forEach(activity => {
                        if (activity.name && !activity.name.toLowerCase().includes('arrival') && !activity.name.toLowerCase().includes('departure')) {
                            activityNames.push(activity.name);
                        }
                    });
                }
                
                if (day.activities?.afternoon) {
                    day.activities.afternoon.forEach(activity => {
                        if (activity.name) {
                            activityNames.push(activity.name);
                        }
                    });
                }
                
                if (day.activities?.evening) {
                    day.activities.evening.forEach(activity => {
                        if (activity.name && !activity.name.toLowerCase().includes('departure')) {
                            activityNames.push(activity.name);
                        }
                    });
                }
                
                const sequenceInDay = activityNames.findIndex(name => 
                    location.title.toLowerCase().includes(name.toLowerCase()) ||
                    name.toLowerCase().includes(location.title.toLowerCase())
                );
                
                if (sequenceInDay !== -1) {
                    return { dayNumber: day.day, sequenceInDay: sequenceInDay + 1 };
                }
            }
            
            return null;
        };

        // Preload all marker images first and filter out locations without valid images
        const preloadImages = async (): Promise<LocationWithCoords[]> => {
            const imageLoadPromises = locationsWithCoords.map((location) => {
                return new Promise<LocationWithCoords | null>((resolve) => {
                    const imageUrl = (location.images && location.images.length > 0 && location.images[0]) 
                        ? location.images[0] 
                        : (location.image && location.image.trim() !== '') 
                            ? location.image 
                            : null;
                    
                    // No image available, skip this location
                    if (!imageUrl) {
                        resolve(null);
                        return;
                    }
                    
                    const img = new window.Image();
                    img.onload = () => resolve(location); // Image loaded successfully
                    img.onerror = () => resolve(null); // Image failed to load, skip this location
                    img.src = imageUrl;
                });
            });

            const results = await Promise.all(imageLoadPromises);
            // Filter out null values (locations without valid images)
            return results.filter((loc): loc is LocationWithCoords => loc !== null);
        };

        // Create new markers using AdvancedMarkerElement
        const createMarkers = async () => {
            // Wait for all images to preload and get locations with valid images
            const locationsWithValidImages = await preloadImages();

            const newMarkers: google.maps.marker.AdvancedMarkerElement[] = [];
            const bounds = new google.maps.LatLngBounds();

            locationsWithValidImages.forEach((location) => {
                const sequence = getLocationSequence(location);
                
                // Get day color for this location
                const dayColor = sequence ? generateDayColor(sequence.dayNumber - 1, dailyItinerary.length) : '#667eea';
                
                // Create custom circular marker content with location image
                const markerDiv = document.createElement('div');
                markerDiv.style.cssText = `
                    width: 56px;
                    height: 56px;
                    border-radius: 14px;
                    border: 4px solid ${dayColor};
                    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25), 0 2px 8px rgba(0, 0, 0, 0.15);
                    overflow: hidden;
                    cursor: pointer;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    background-color: #ffffff;
                    position: relative;
                    transform-origin: center bottom;
                `;

                // Create and add image - we know it's valid because of preloading
                const img = document.createElement('img');
                const imageUrl = (location.images && location.images.length > 0 && location.images[0]) 
                    ? location.images[0] 
                    : location.image;
                
                img.src = imageUrl;
                img.alt = location.title;
                img.style.cssText = `
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                `;

                markerDiv.appendChild(img);

            // Add sequence number badge if available
            if (sequence) {
                const badge = document.createElement('div');
                badge.textContent = sequence.sequenceInDay.toString();
                badge.style.cssText = `
                    position: absolute;
                    top: 0;
                    right: 0;
                    width: 20px;
                    height: 20px;
                    border-radius: 50%;
                    background: ${dayColor};
                    color: white;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 12px;
                    font-weight: bold;
                    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
                    border: 2px solid white;
                    z-index: 10;
                `;
                markerDiv.appendChild(badge);
            }

            const position = {
                lat: location.latitude,
                lng: location.longitude,
            };

            const marker = new google.maps.marker.AdvancedMarkerElement({
                map,
                position,
                content: markerDiv,
                title: location.title,
                zIndex: 1,
            });

            // Add hover effect for visual feedback only
            markerDiv.addEventListener('mouseenter', () => {
                markerDiv.style.transform = 'scale(1.15) translateY(-4px)';
                markerDiv.style.boxShadow = '0 12px 28px rgba(0, 0, 0, 0.35), 0 6px 16px rgba(0, 0, 0, 0.25)';
                markerDiv.style.zIndex = '1000';
                
                // @ts-ignore - zIndex property exists but TypeScript doesn't know it
                marker.zIndex = 9999;
            });

            markerDiv.addEventListener('mouseleave', () => {
                markerDiv.style.transform = 'scale(1) translateY(0)';
                markerDiv.style.boxShadow = '0 6px 20px rgba(0, 0, 0, 0.25), 0 2px 8px rgba(0, 0, 0, 0.15)';
                markerDiv.style.zIndex = '1';
                
                // @ts-ignore
                marker.zIndex = 1;
            });

            // Open info window on click
            marker.addListener('click', () => {
                handleMarkerClick(location);
            });

                newMarkers.push(marker);
                bounds.extend(position);
            });

            setMarkers(newMarkers);

            // Fit map to show all markers with padding
            if (newMarkers.length > 0) {
                // Store initial bounds for reset functionality
                initialBoundsRef.current = bounds;
                
                map.fitBounds(bounds, {
                    top: 80,    // padding in pixels
                    right: 80,
                    bottom: 120,
                    left: 80,
                });

                // Set appropriate zoom level based on number of markers
                const listener = google.maps.event.addListenerOnce(map, 'bounds_changed', () => {
                    const currentZoom = map.getZoom();
                    if (newMarkers.length === 1) {
                        // Single marker - show neighborhood level
                        if (currentZoom && currentZoom > 14) {
                            map.setZoom(14);
                        }
                    } else if (newMarkers.length === 2) {
                        // Two markers - ensure good visibility
                        if (currentZoom && currentZoom > 13) {
                            map.setZoom(13);
                        }
                    } else {
                        // Multiple markers - ensure all are visible with context
                        if (currentZoom && currentZoom > 12) {
                            map.setZoom(12);
                        }
                    }
                });
                setIsLoading(false);
            }

            // Mark marker images as loaded
            setAreMarkerImagesLoaded(true);
            
            // Return cleanup function
            return () => {
                newMarkers.forEach(marker => {
                    marker.map = null;
                });
            };
        };
        
        // Call createMarkers and handle cleanup
        let cleanup: (() => void) | undefined;
        createMarkers().then((cleanupFn) => {
            cleanup = cleanupFn;
        });

        
        // Cleanup function
        return () => {
            if (cleanup) {
                cleanup();
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [map, isGoogleLoaded, locationsWithCoords]);

    // Fetch and draw routes for each day
    useEffect(() => {
        if (!map || !isGoogleLoaded || locationsWithCoords.length === 0 || !dailyItinerary || dailyItinerary.length === 0) {
            setRoutePolylines([]);
            // Routes aren't needed, mark as loaded
            setAreRoutesLoaded(true);
            return;
        }

        // Reset routes loaded state when starting to fetch
        setAreRoutesLoaded(false);

        const fetchRoutes = async () => {
            const polylines: Array<{ 
                path: google.maps.LatLng[]; 
                color: string; 
                day: number; 
                dayTitle?: string;
                duration?: string;
                distance?: string;
                segmentIndex?: number;
            }> = [];
            
            // Helper function to get all activity names for a day
            const getActivityNames = (day: DayItinerary): string[] => {
                const names: string[] = [];
                
                if (day.activities?.morning) {
                    day.activities.morning.forEach(activity => {
                        if (activity.name && !activity.name.toLowerCase().includes('arrival') && !activity.name.toLowerCase().includes('departure')) {
                            names.push(activity.name);
                        }
                    });
                }
                
                if (day.activities?.afternoon) {
                    day.activities.afternoon.forEach(activity => {
                        if (activity.name) {
                            names.push(activity.name);
                        }
                    });
                }
                
                if (day.activities?.evening) {
                    day.activities.evening.forEach(activity => {
                        if (activity.name && !activity.name.toLowerCase().includes('departure')) {
                            names.push(activity.name);
                        }
                    });
                }
                
                return names;
            };

            // Generate shades of red and orange for each day
            const generateDayColor = (dayIndex: number, totalDays: number): string => {
                // Red to Orange gradient palette
                const colors = [
                    '#DC2626', // Deep Red
                    '#EF4444', // Red
                    '#F87171', // Light Red
                    '#FB923C', // Orange
                    '#F97316', // Deep Orange
                    '#FDBA74', // Light Orange
                    '#FCA5A5', // Soft Red
                    '#FF6B6B', // Coral Red
                    '#FF8C42', // Bright Orange
                    '#FFB347', // Peach Orange
                ];
                
                // If we have more days than colors, cycle through
                if (dayIndex < colors.length) {
                    return colors[dayIndex];
                } else {
                    const baseColorIndex = dayIndex % colors.length;
                    return colors[baseColorIndex];
                }
            };

            // Group locations by day using their day property
            const locationsByDay = new Map<number, LocationWithCoords[]>();
            
            // First try to use the day property directly from locations
            for (const location of locationsWithCoords) {
                if (location.day !== undefined) {
                    if (!locationsByDay.has(location.day)) {
                        locationsByDay.set(location.day, []);
                    }
                    locationsByDay.get(location.day)!.push(location);
                }
            }
            
            // If no locations have day property, fall back to matching with activities
            if (locationsByDay.size === 0) {
                for (const location of locationsWithCoords) {
                    for (const day of dailyItinerary) {
                        const activityNames = getActivityNames(day);
                        const matchesDay = activityNames.some(activityName => 
                            location.title.toLowerCase().includes(activityName.toLowerCase()) ||
                            activityName.toLowerCase().includes(location.title.toLowerCase()) ||
                            // More flexible matching
                            activityName.toLowerCase().split(' ').some(word => 
                                word.length > 3 && location.title.toLowerCase().includes(word)
                            )
                        );
                        
                        if (matchesDay) {
                            if (!locationsByDay.has(day.day)) {
                                locationsByDay.set(day.day, []);
                            }
                            locationsByDay.get(day.day)!.push(location);
                            break; // Don't add the same location to multiple days
                        }
                    }
                }
            }
            
            // Sort locations within each day by sequence
            for (const [day, locations] of locationsByDay.entries()) {
                locations.sort((a, b) => {
                    const seqA = a.sequence !== undefined ? a.sequence : 999;
                    const seqB = b.sequence !== undefined ? b.sequence : 999;
                    return seqA - seqB;
                });
            }
            
            // If no locations were matched, fall back to connecting all locations in sequence
            if (locationsByDay.size === 0 && locationsWithCoords.length >= 2) {
                // Create a single route through all locations
                const allLocations = [...locationsWithCoords];
                
                // Check if all locations are unique
                const uniqueCoords = new Set(allLocations.map(loc => `${loc.latitude},${loc.longitude}`));
                if (uniqueCoords.size >= 2) {
                    try {
                        const origin = { lat: allLocations[0].latitude, lng: allLocations[0].longitude };
                        const destination = { lat: allLocations[allLocations.length - 1].latitude, lng: allLocations[allLocations.length - 1].longitude };
                        const waypoints = allLocations.slice(1, -1).map(loc => ({ lat: loc.latitude, lng: loc.longitude }));
                        
                        const directions = await getDirections(origin, destination, waypoints.length > 0 ? waypoints : undefined);
                        
                        if (directions?.polyline && window.google?.maps?.geometry?.encoding) {
                            const decodedPath = google.maps.geometry.encoding.decodePath(directions.polyline);
                            const color = generateDayColor(0, 1);
                            
                            polylines.push({
                                path: decodedPath,
                                color,
                                day: 0,
                                dayTitle: 'Overall Route',
                                duration: directions.duration,
                                distance: directions.distance,
                            });
                        } else {
                            const path = allLocations.map(loc => new google.maps.LatLng(loc.latitude, loc.longitude));
                            const color = generateDayColor(0, 1);
                            
                            polylines.push({
                                path,
                                color,
                                day: 0,
                                dayTitle: 'Overall Route',
                            });
                        }
                    } catch (error) {
                        console.error('Failed to create overall route:', error);
                    }
                }
            }
            
            // Process each day that has locations - fetch routes between consecutive locations
            for (const [dayNumber, dayLocations] of locationsByDay.entries()) {
                if (dayLocations.length < 2) {
                    continue;
                }
                
                const dayIndex = dailyItinerary.findIndex(d => d.day === dayNumber);
                const color = generateDayColor(dayIndex >= 0 ? dayIndex : 0, dailyItinerary.length);
                const dayItinerary = dailyItinerary.find(d => d.day === dayNumber);
                
                for (let i = 0; i < dayLocations.length - 1; i++) {
                    const origin = dayLocations[i];
                    const destination = dayLocations[i + 1];
                    
                    if (origin.latitude === destination.latitude && origin.longitude === destination.longitude) {
                        continue;
                    }
                    
                    try {
                        const directions = await getDirections(
                            { lat: origin.latitude, lng: origin.longitude },
                            { lat: destination.latitude, lng: destination.longitude }
                        );
                        
                        if (directions?.polyline && window.google?.maps?.geometry?.encoding) {
                            const decodedPath = google.maps.geometry.encoding.decodePath(directions.polyline);
                            
                            polylines.push({
                                path: decodedPath,
                                color,
                                day: dayNumber,
                                dayTitle: dayItinerary?.title || `Day ${dayNumber}`,
                                duration: directions.duration,
                                distance: directions.distance,
                                segmentIndex: i,
                            });
                        } else {
                            // Fallback: straight line
                            const path = [
                                new google.maps.LatLng(origin.latitude, origin.longitude),
                                new google.maps.LatLng(destination.latitude, destination.longitude)
                            ];
                            
                            polylines.push({
                                path,
                                color,
                                day: dayNumber,
                                dayTitle: dayItinerary?.title || `Day ${dayNumber}`,
                                segmentIndex: i,
                            });
                        }
                        
                        // Add delay to avoid rate limiting
                        await new Promise(resolve => setTimeout(resolve, 300));
                    } catch (error) {
                        console.error(`Failed to fetch segment ${i + 1} for day ${dayNumber}:`, error);
                    }
                }
            }
            
            setRoutePolylines(polylines);
            setAreRoutesLoaded(true);
        };

        fetchRoutes();
    }, [map, isGoogleLoaded, locationsWithCoords, dailyItinerary]);

    // Turn off loading only when markers are fully mounted and map is zoomed
    useEffect(() => {
        if (!areCoordinatesLoaded) {
            return;
        }

        if (!areMarkerImagesLoaded) {
            return;
        }

        if (!areMarkersMounted) {
            return;
        }
    }, [areCoordinatesLoaded, areMarkerImagesLoaded, areMarkersMounted, items.length]);

    // Memoize visible polylines to force React to unmount/remount when day changes
    const visiblePolylines = React.useMemo(() => {
        if (selectedDay === null) {
            return [];
        }
        return routePolylines.filter(polyline => polyline.day === selectedDay);
    }, [selectedDay, routePolylines]);

    // Get Google Maps API key from environment
    const googleMapsApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

    if (!googleMapsApiKey) {
        return (
            <div className={`${styles.errorContainer} ${className}`} style={{ height }}>
                <p>Google Maps API key is missing. Please add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your environment variables.</p>
            </div>
        );
    }

    const renderMap = () => {
        if (!isGoogleLoaded) {
            return null;
        }
        
        return (
            <GoogleMap
                mapContainerStyle={containerStyle}
                center={mapCenter}
                zoom={mapZoom}
                onLoad={(mapInstance) => setMap(mapInstance)}
                onClick={() => {
                    if (!isModalOpen) {
                        setHoveredLocation(null);
                    }
                }}
                options={{
                    mapId: '72bc7280a3bb918edf26a4fe',
                    streetViewControl: false,
                    mapTypeControl: true,
                    fullscreenControl: true,
                    zoomControl: true,
                    gestureHandling: 'greedy'
                }}
            >
                {/* Draw route polylines for each day with modern styling - key includes selectedDay to force remount */}
                {selectedDay !== null && (
                    <React.Fragment key={`polyline-group-day-${selectedDay}`}>
                        {visiblePolylines.map((polyline, index) => {
                            
                            const midIndex = Math.floor(polyline.path.length / 2);
                            const midPoint = polyline.path[midIndex];
                            
                            return (
                                <React.Fragment key={`polyline-selected-${selectedDay}-day-${polyline.day}-seg-${polyline.segmentIndex ?? index}-idx-${index}`}>
                                    <Polyline
                                        key={`polyline-${selectedDay}-${polyline.day}-seg-${polyline.segmentIndex ?? index}-idx-${index}`}
                                        path={polyline.path}
                                        onLoad={(polylineInstance) => {
                                            // Ensure polyline is visible when loaded
                                            if (polylineInstance) {
                                                polylineInstance.setOptions({
                                                    visible: true,
                                                });
                                            }
                                        }}
                                        onUnmount={(polylineInstance) => {
                                            // Clean up polyline when unmounting
                                            if (polylineInstance && polylineInstance.setMap) {
                                                polylineInstance.setMap(null);
                                            }
                                        }}
                                        options={{
                                    strokeColor: polyline.color,
                                    strokeOpacity: 0.9,
                                    strokeWeight: 5,
                                    geodesic: true
                                }}
                            />
                            
                            {/* Duration label at midpoint */}
                            {polyline.duration && midPoint && (
                                <InfoWindow
                                    position={{ lat: midPoint.lat(), lng: midPoint.lng() }}
                                    options={{
                                        disableAutoPan: true,
                                        pixelOffset: new window.google.maps.Size(0, 0),
                                    }}
                                >
                                    <div className={styles.durationLabel}>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ marginRight: '6px' }}>
                                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" fill="currentColor" opacity="0.3"/>
                                            <path d="M12.5 7H11v6l5.25 3.15.75-1.23-4.5-2.67z" fill="currentColor"/>
                                        </svg>
                                        <span>{polyline.duration}</span>
                                    </div>
                                </InfoWindow>
                            )}
                        </React.Fragment>
                        );
                    })}
                    </React.Fragment>
                )}
                
                {hoveredLocation && (!modalLocationId || hoveredLocation.id === modalLocationId) && 
                    typeof window !== 'undefined' && 
                    window.google?.maps?.Size && (() => {
                        return <InfoWindow
                            position={{
                                lat: hoveredLocation.latitude,
                                lng: hoveredLocation.longitude,
                            }}
                            options={{
                                pixelOffset: new window.google.maps.Size(0, -25),
                                disableAutoPan: false, // Allow panning to show info window
                            }}
                            onCloseClick={() => setHoveredLocation(null)}
                        >
                            <div className={styles.infoWindowContent}>
                                <LocationCard
                                    item={hoveredLocation}
                                    aspectRatio="3/4"
                                    onClick={() => {
                                        handleOpenModal(hoveredLocation);
                                    }}
                                />
                            </div>
                        </InfoWindow>;
                    })()}
            </GoogleMap>
        );
    };

    // Generate color for legend (same as in fetchRoutes) - Red to Orange shades
    const generateDayColor = (dayIndex: number, totalDays: number): string => {
        const colors = [
            '#DC2626', // Deep Red
            '#EF4444', // Red
            '#F87171', // Light Red
            '#FB923C', // Orange
            '#F97316', // Deep Orange
            '#FDBA74', // Light Orange
            '#FCA5A5', // Soft Red
            '#FF6B6B', // Coral Red
            '#FF8C42', // Bright Orange
            '#FFB347', // Peach Orange
        ];
        
        if (dayIndex < colors.length) {
            return colors[dayIndex];
        } else {
            const baseColorIndex = dayIndex % colors.length;
            return colors[baseColorIndex];
        }
    };

    const legendDays = React.useMemo(() => {
        const uniqueDays = new Map<number, { color: string; title: string }>();
        routePolylines.forEach(polyline => {
            if (!uniqueDays.has(polyline.day)) {
                const dayLabel = polyline.day > 0 ? `Day ${polyline.day}` : 'Overall Route';
                const fullTitle = polyline.dayTitle && polyline.day > 0
                    ? `${dayLabel}: ${polyline.dayTitle}`
                    : polyline.dayTitle || dayLabel;
                
                uniqueDays.set(polyline.day, {
                    color: polyline.color,
                    title: fullTitle,
                });
            }
        });
        return Array.from(uniqueDays.entries()).sort((a, b) => a[0] - b[0]);
    }, [routePolylines]);

    return (
        <div className={`${styles.locationMapsContainer} ${className}`} style={{ height, position: 'relative' }}>

            {isLoading && (
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10, backgroundColor: 'rgba(0, 0, 0, 0.8)' }}>
                    <MapSkeleton height={height} />
                </div>
            )}
            
            {legendDays.length > 0 && showLegend && (
                <div className={styles.mapLegend}>
                    <div className={styles.legendHeader}>
                        <span className={styles.legendTitle}>Route Days</span>
                        <button 
                            className={styles.legendToggle}
                            onClick={() => setShowLegend(false)}
                            aria-label="Hide legend"
                        >
                            ×
                        </button>
                    </div>
                    <div className={styles.legendItems}>
                        {legendDays.map(([day, info]) => (
                            <div 
                                key={day} 
                                className={`${styles.legendItem} ${selectedDay === day ? styles.legendItemActive : ''}`}
                                onClick={() => handleZoomToDay(day)}
                                style={{ cursor: 'pointer' }}
                                title={`View ${info.title}`}
                            >
                                <div 
                                    className={styles.legendColorBox}
                                    style={{ backgroundColor: info.color }}
                                />
                                <span className={styles.legendLabel}>
                                    {info.title}
                                </span>
                                {selectedDay === day && (
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ marginLeft: 'auto' }}>
                                        <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
            {legendDays.length > 0 && !showLegend && (
                <button 
                    className={styles.showLegendButton}
                    onClick={() => setShowLegend(true)}
                    aria-label="Show legend"
                >
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                        <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    Routes
                </button>
            )}
            
            {hasZoomedIn && locationsWithCoords.length > 1 && (
                <button 
                    className={styles.resetViewButton}
                    onClick={handleResetView}
                    aria-label="Reset view to show all locations"
                    title="Reset view to show all locations"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                        <path d="M3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12Z" stroke="currentColor" strokeWidth="2"/>
                        <path d="M8 12L12 8L16 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M8 16L12 12L16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    Reset View
                </button>
            )}
            
            <LoadScript
                key={LOAD_SCRIPT_KEY}
                googleMapsApiKey={googleMapsApiKey}
                onLoad={() => {
                    setIsGoogleLoaded(true);
                }}
                onError={() => {
                    setIsLoading(false);
                    console.error('Failed to load Google Maps');
                }}
                libraries={GOOGLE_MAPS_LIBRARIES}
            >
                {renderMap()}
            </LoadScript>
            <LocationModal
                item={hoveredLocation}
                isOpen={isModalOpen}
                onClose={handleCloseModal}
            />
        </div>
    );
};

export default LocationMaps;