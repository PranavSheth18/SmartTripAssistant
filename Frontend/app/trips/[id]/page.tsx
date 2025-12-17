'use client';
import React, { useEffect, useState, useRef, useMemo } from 'react';
import { apiFetch } from '@/lib/http';
import { searchPlace, getPlaceDetails, getPlacePhotoUrl } from '@/lib/googlePlaces';
import { LocationImageItem } from '@/components/LocationImageGallery';
import ChatBox from '@/components/ChatBox';
import ResizablePanels from '@/components/ResizablePanel';
import LocationMaps from '@/components/LocationMaps';
import ItinearyTabs from '@/components/ItinearyTabs';
import { TripHeaderSkeleton } from '@/components/SkeletonLoader';
import { generatePlaceholderUrl } from '@/components/PlaceholderImage';

interface ItineraryLocation {
  sequence: number;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
}

interface Itinerary {
  key_locations: {
    [key: string]: ItineraryLocation[];
  };
  trip_overview?: any;
  daily_itinerary: any;
  accommodations?: any; 
  food_recommendations?: any;
  travel_tips?: any;
  budget_estimate?: {
    total?: string;
    [key: string]: string | undefined;
  };
  transportation?: any;
  alternative_activities?: any;
}

interface ChatSession {
  id: number;
  title: string;
  trip: number | null;
  created_at: string;
  last_activity_at: string;
  messages_count: number;
}

interface Trip {
  id: number;
  name: string;
  initial_location_query: string;
  created_at: Date;
  updated_at: Date;
  itinerary: Itinerary;
  start_date: Date;
  end_date: Date;
  number_of_days: number;
  location: string;
  starting_from: string;
}

export default function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = React.use(params);
  const chatSessionId = resolvedParams.id as string;
  const [tripId, setTripId] = useState<number | null>(null);

  const [trip, setTrip] = useState<Trip | null>(null);
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);
  const [locationImages, setLocationImages] = useState<Record<string, string>>({});
  const [locationImageArrays, setLocationImageArrays] = useState<Record<string, string[]>>({});
  const [locationPlaceIds, setLocationPlaceIds] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [tripDataLoading, setTripDataLoading] = useState(true);
  const [imagesLoading, setImagesLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshingTrip, setIsRefreshingTrip] = useState(false);
  const loadingStartTime = useRef<number>(Date.now());
  const refreshInFlightRef = useRef(false);

  // Helper function to ensure minimum loading time for smooth UX
  const setLoadingWithMinDelay = (value: boolean) => {
    if (!value) {
      setTimeout(() => {
        setLoading(false);
      }, 300);
    } else {
      setLoading(true);
    }
  };

  useEffect(() => {
    const fetchChatSession = async () => {
      setLoadingWithMinDelay(true);
      try {
        const response = await apiFetch(`/api/chats/${chatSessionId}`);

        if (response.ok) {
          const data = await response.json();
          const tripData = data.trip as number;
          setTripId(tripData);
          setChatSession(data.chat_session as ChatSession)
        } else {
          const errorData = await response.json().catch(() => ({}));
          setError(errorData.error || 'Failed to load trip');
          setLoadingWithMinDelay(false);
        }
      } catch (err) {
        console.error('Error fetching trip:', err);
        setError('An unexpected error occurred');
        setLoadingWithMinDelay(false);
      }
    };

    if (chatSessionId !== null && chatSessionId !== '0') {
      fetchChatSession();
    } else {
      // If no valid chat session ID, set loading to false to allow rendering
      setLoadingWithMinDelay(false);
      // You might want to redirect to a different page or show an error
      setError('No valid chat session found');
    }
  }, [chatSessionId]);

  const refreshTrip = async () => {
    if (!tripId || tripId === 0 || refreshInFlightRef.current) return;
    refreshInFlightRef.current = true;
    setIsRefreshingTrip(true);
    
    try {
      const response = await apiFetch(`/api/trips/${tripId}`);
      if (response.ok) {
        const data = await response.json();
        const tripData = data as Trip;
        setTrip(tripData);

        const chatResponse = await apiFetch(`/api/chats/${chatSessionId}`);
        if (chatResponse.ok) {
          const chatData = await chatResponse.json();
          setChatSession(chatData.chat_session as ChatSession);
          window.dispatchEvent(new Event('chatUpdated'));
        }
      }
    } catch (error) {
      console.error('Error refreshing trip:', error);
    } finally {
      refreshInFlightRef.current = false;
      setIsRefreshingTrip(false);
    }
  };

  useEffect(() => {
    const fetchLocationImages = async (keyLocations: { [key: string]: ItineraryLocation[] }, destination: string) => {
      setImagesLoading(true);
      try {
        const imageMap: Record<string, string> = {};
        const imageArrayMap: Record<string, string[]> = {};
        const placeIdMap: Record<string, string> = {};

        // Flatten all locations from all days
        const allLocations: Array<ItineraryLocation & { day: string }> = [];
        Object.entries(keyLocations).forEach(([day, locations]) => {
          locations.forEach(loc => {
            allLocations.push({ ...loc, day });
          });
        });

        // Fetch images sequentially to avoid rate limits
        for (const location of allLocations) {
          try {
            // Create unique key: "day_1_1", "day_1_2", etc.
            const locationKey = `${location.day}_${location.sequence}`;

            // Search for place using Google Places API
            const searchResult = await searchPlace(location.name);
            
            if (searchResult?.place_id) {
              placeIdMap[locationKey] = searchResult.place_id;
              
              // Get place details including photos
              const placeDetails = await getPlaceDetails(searchResult.place_id);
              
              if (placeDetails?.photos && placeDetails.photos.length > 0) {
                // Get multiple photos (up to 5)
                const photoUrls = placeDetails.photos.slice(0, 5).map(photo => 
                  getPlacePhotoUrl(photo.photo_reference, 800)
                );
                
                imageArrayMap[locationKey] = photoUrls;
                imageMap[locationKey] = photoUrls[0]; // Primary image
              } else {
                // Use placeholder with location initials
                const placeholderUrl = generatePlaceholderUrl(location.name, 400, 400);
                imageMap[locationKey] = placeholderUrl;
                imageArrayMap[locationKey] = [placeholderUrl];
              }
            } else {
              // Use placeholder with location initials
              const placeholderUrl = generatePlaceholderUrl(location.name, 400, 400);
              imageMap[locationKey] = placeholderUrl;
              imageArrayMap[locationKey] = [placeholderUrl];
            }

            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 200));
          } catch (error) {
            console.debug(`Error fetching images for ${location.name}:`, error);
            const locationKey = `${location.day}_${location.sequence}`;
            // Use placeholder with location initials when API fails
            const placeholderUrl = generatePlaceholderUrl(location.name, 400, 400);
            imageMap[locationKey] = placeholderUrl;
            imageArrayMap[locationKey] = [placeholderUrl];
          }
        }

        setLocationImages(imageMap);
        setLocationImageArrays(imageArrayMap);
        setLocationPlaceIds(placeIdMap);
      } catch (error) {
        console.error('Error fetching location images:', error);
      } finally {
        setImagesLoading(false);
      }
    };

    const fetchTrip = async () => {
      setTripDataLoading(true);
      try {
        const response = await apiFetch(`/api/trips/${tripId}`);
        if (response.ok) {
          const data = await response.json();
          const tripData = data as Trip;
          setTrip(tripData);
          setTripDataLoading(false);
          setLoadingWithMinDelay(false);
          
          // Fetch images for locations if they exist (in background)
          if (tripData.itinerary?.key_locations && Object.keys(tripData.itinerary.key_locations).length > 0) {
            fetchLocationImages(tripData.itinerary.key_locations, tripData.initial_location_query as string);
          } else {
            setImagesLoading(false);
          }
        }
      } catch (error) {
        console.error('Error fetching trip:', error);
        setError('An unexpected error occurred');
        setTripDataLoading(false);
        setLoadingWithMinDelay(false);
        setImagesLoading(false);
      }
    };

    if (tripId) {
      fetchTrip();
    }
  }, [tripId]);

  const locationItems: LocationImageItem[] = useMemo(() => {
    if (!trip?.itinerary?.key_locations) return [];
    
    // Flatten all locations from all days and add day information
    const items: LocationImageItem[] = [];
    Object.entries(trip.itinerary.key_locations).forEach(([day, locations]) => {
      locations.forEach(location => {
        const locationKey = `${day}_${location.sequence}`;
        const dayNumber = parseInt(day.replace('day_', ''));
        
        items.push({
          id: locationKey,
          title: location.name,
          description: location.description,
          image: locationImages[locationKey] || '',
          images: locationImageArrays[locationKey] || [],
          location: location.name,
          latitude: location.latitude,
          longitude: location.longitude,
          place_id: locationPlaceIds[locationKey] || undefined,
          day: dayNumber,
          sequence: location.sequence,
        });
      });
    });
    
    // Sort by day then sequence
    return items.sort((a, b) => {
      if (a.day !== b.day) return (a.day || 0) - (b.day || 0);
      return (a.sequence || 0) - (b.sequence || 0);
    });
  }, [trip, locationImages, locationImageArrays, locationPlaceIds]);

  // Only show error state if there's an actual error
  if (error && !trip) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="alert alert-error max-w-md mx-auto">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
          <button className="btn btn-primary mt-4" onClick={() => window.location.href = '/'}>
            Return Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden font-sans">
      <main className="h-full w-full">
        <ResizablePanels
          minRightWidth={300}
          maxRightWidth={600}
          defaultRightWidth={400}
          storageKey="chatbox-width"
          leftPanel={
            <div className="h-screen overflow-y-auto overflow-x-hidden p-10">
              {/* Header with skeleton support */}
              {tripDataLoading || !trip ? (
                <TripHeaderSkeleton />
              ) : (
                <div className="mb-8">
                  <h1 className="text-3xl font-bold mb-2">Your {trip.name}</h1>
                  <p className="text-gray-600 dark:text-gray-400">
                    Exploring {trip.location || trip.initial_location_query}
                  </p>
                </div>
              )}
              
              {/* LocationMaps with its own skeleton */}
              <LocationMaps
                items={locationItems}
                height="600px"
                dailyItinerary={trip?.itinerary?.daily_itinerary || []}
              />
              
              {/* ItinearyTabs with its own skeleton */}
              <div className="mt-4">
                {trip && (
                  <ItinearyTabs trip={trip} />
                )}
              </div>
            </div>
          }
          rightPanel={
            <div className="flex flex-col h-screen p-6 pb-8 bg-base-200 border border-base-300 dark:border-gray-600 dark:bg-gray-800 rounded-2xl rounded-tr-none rounded-br-none">
              <div className="flex items-center justify-between mb-4 border-b border-gray-300 dark:border-gray-600 pb-4">
                {tripDataLoading || !trip ? (
                  <div className="h-8 w-48 bg-gray-300 dark:bg-gray-700 rounded animate-pulse"></div>
                ) : (
                  <>
                    <h2 className="text-2xl font-bold">{chatSession?.title || trip.name}</h2>
                    {isRefreshingTrip && <span className="text-sm text-gray-500 dark:text-gray-400 animate-pulse">Updating trip...</span>}
                  </>
                )}
              </div>
              
              {/* ChatBox with its own skeleton */}
              {trip && (
                <ChatBox 
                  searchedLocation={trip.initial_location_query as string} 
                  chatSessionId={Number(chatSessionId)}
                  trip={{
                    initial_location_query: trip.initial_location_query,
                    number_of_days: trip.number_of_days,
                    location: trip.location,
                    itinerary: trip.itinerary,
                    starting_from: trip.starting_from
                  }}
                  onTripUpdate={refreshTrip}
                />
              )}
            </div>
          }
        />
      </main>
    </div>
  );
}
