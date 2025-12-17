/**
 * Google Places API service using Next.js API routes.
 * This avoids CORS issues by proxying through the backend.
 */

export interface PlaceReview {
    author_name: string;
    author_url?: string;
    profile_photo_url?: string;
    rating: number;
    text: string;
    relative_time_description: string;
    time: number;
}

export interface PlacePhoto {
    photo_reference: string;
    height: number;
    width: number;
}

export interface PlaceDetails {
    place_id: string;
    name: string;
    formatted_address?: string;
    rating?: number;
    user_ratings_total?: number;
    reviews?: PlaceReview[];
    geometry?: {
        location: {
            lat: number;
            lng: number;
        };
    };
    url?: string; // Google Maps URL
    photos?: PlacePhoto[];
    types?: string[];
}

export interface PlaceSearchResult {
    place_id: string;
    name: string;
    formatted_address?: string;
    geometry?: {
        location: {
            lat: number;
            lng: number;
        };
    };
    rating?: number;
    user_ratings_total?: number;
}

/**
 * Search for a place by text query
 */
export async function searchPlace(query: string): Promise<PlaceSearchResult | null> {
    try {
        const response = await fetch(`/api/places/search?query=${encodeURIComponent(query)}`);
        
        if (!response.ok) {
            console.warn('Place search failed:', response.status);
            return null;
        }

        return await response.json();
    } catch (error) {
        console.error('Error searching place:', error);
        return null;
    }
}

/**
 * Get place details including reviews
 */
export async function getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
    try {
        const response = await fetch(`/api/places/details?place_id=${encodeURIComponent(placeId)}`);
        
        if (!response.ok) {
            console.warn('Place details fetch failed:', response.status);
            return null;
        }

        return await response.json();
    } catch (error) {
        console.error('Error fetching place details:', error);
        return null;
    }
}

/**
 * Search for a place and get its details in one flow
 */
export async function searchAndGetPlaceDetails(query: string): Promise<PlaceDetails | null> {
    const searchResult = await searchPlace(query);
    if (!searchResult?.place_id) return null;
    return getPlaceDetails(searchResult.place_id);
}

/**
 * Get place photo URL (still requires direct Google API call, but photos work cross-origin)
 */
export function getPlacePhotoUrl(photoReference: string, maxWidth: number = 400): string {
    // Photo URLs work cross-origin as they redirect to actual image URLs
    return `/api/places/photo?photo_reference=${photoReference}&maxwidth=${maxWidth}`;
}

export interface DirectionsStep {
    distance: string;
    duration: string;
    instruction: string;
    polyline: string;
}

export interface DirectionsResult {
    distance: string;
    distanceValue: number; // in meters
    duration: string;
    durationValue: number; // in seconds
    polyline: string;
    bounds: {
        northeast: { lat: number; lng: number };
        southwest: { lat: number; lng: number };
    };
    steps: DirectionsStep[];
}

/**
 * Get directions between two points
 */
export async function getDirections(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    waypoints?: Array<{ lat: number; lng: number }>
): Promise<DirectionsResult | null> {
    try {
        const originStr = `${origin.lat},${origin.lng}`;
        const destinationStr = `${destination.lat},${destination.lng}`;
        
        let url = `/api/places/directions?origin=${encodeURIComponent(originStr)}&destination=${encodeURIComponent(destinationStr)}`;
        
        if (waypoints && waypoints.length > 0) {
            const waypointsStr = waypoints.map(wp => `${wp.lat},${wp.lng}`).join('|');
            url += `&waypoints=${encodeURIComponent(waypointsStr)}`;
        }
        
        const response = await fetch(url);
        
        if (!response.ok) {
            console.warn('Directions fetch failed:', response.status);
            return null;
        }
        
        return await response.json();
    } catch (error) {
        console.error('Error fetching directions:', error);
        return null;
    }
}
