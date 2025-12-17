import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || '';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const origin = searchParams.get('origin'); // lat,lng
    const destination = searchParams.get('destination'); // lat,lng
    const waypoints = searchParams.get('waypoints'); // Optional: lat1,lng1|lat2,lng2|...

    if (!origin || !destination) {
        return NextResponse.json({ error: 'Origin and destination parameters are required' }, { status: 400 });
    }

    if (!GOOGLE_API_KEY) {
        console.error('GOOGLE_API_KEY is not set in environment variables');
        return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
    }

    try {
        // Use the new Routes API (Compute Routes)
        const url = 'https://routes.googleapis.com/directions/v2:computeRoutes';
        
        // Parse origin and destination
        const [originLat, originLng] = origin.split(',').map(Number);
        const [destLat, destLng] = destination.split(',').map(Number);
        
        // Build request body
        const requestBody: any = {
            origin: {
                location: {
                    latLng: {
                        latitude: originLat,
                        longitude: originLng
                    }
                }
            },
            destination: {
                location: {
                    latLng: {
                        latitude: destLat,
                        longitude: destLng
                    }
                }
            },
            travelMode: 'DRIVE',
            routingPreference: 'TRAFFIC_AWARE',
            computeAlternativeRoutes: false,
            routeModifiers: {
                avoidTolls: false,
                avoidHighways: false,
                avoidFerries: false
            },
            languageCode: 'en-US',
            units: 'IMPERIAL'
        };
        
        // Add waypoints if provided
        if (waypoints) {
            const waypointsList = waypoints.split('|').map(wp => {
                const [lat, lng] = wp.split(',').map(Number);
                return {
                    location: {
                        latLng: {
                            latitude: lat,
                            longitude: lng
                        }
                    }
                };
            });
            requestBody.intermediates = waypointsList;
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': GOOGLE_API_KEY,
                'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs'
            },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();

        if (response.ok && data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const leg = route.legs?.[0];
            
            // Convert meters to miles for display
            const distanceMeters = route.distanceMeters || 0;
            const distanceMiles = (distanceMeters * 0.000621371).toFixed(1);
            
            // Convert seconds to readable format
            const durationSeconds = parseInt(route.duration?.replace('s', '') || '0');
            const hours = Math.floor(durationSeconds / 3600);
            const minutes = Math.floor((durationSeconds % 3600) / 60);
            const durationText = hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;
            
            return NextResponse.json({
                distance: `${distanceMiles} mi`,
                distanceValue: distanceMeters,
                duration: durationText,
                durationValue: durationSeconds,
                polyline: route.polyline?.encodedPolyline || '',
                bounds: {
                    northeast: { lat: 0, lng: 0 },
                    southwest: { lat: 0, lng: 0 }
                },
                steps: []
            });
        }

        console.error('Routes API failed:', response.status, data);
        return NextResponse.json({ 
            error: 'No route found',
            status: response.status,
            message: data.error?.message || 'Unknown error'
        }, { status: 404 });
    } catch (error) {
        console.error('Routes API error:', error);
        return NextResponse.json({ error: 'Failed to get directions' }, { status: 500 });
    }
}


