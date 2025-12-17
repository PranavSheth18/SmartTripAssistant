import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || '';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('query');

    if (!query) {
        return NextResponse.json({ error: 'Query parameter is required' }, { status: 400 });
    }

    if (!GOOGLE_API_KEY) {
        console.error('GOOGLE_API_KEY is not set in environment variables');
        return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
    }

    try {
        // Use Text Search for better results
        const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?` +
            `query=${encodeURIComponent(query)}` +
            `&language=en` +
            `&key=${GOOGLE_API_KEY}`;
        
        const response = await fetch(url);
        const data = await response.json();

        // Handle specific error cases
        if (data.status === 'REQUEST_DENIED') {
            console.error('REQUEST_DENIED - Possible causes:');
            console.error('1. Places API not enabled in Google Cloud Console');
            console.error('2. Billing not fully activated (can take 5-10 minutes)');
            console.error('3. API key restrictions blocking the request');
            console.error('Error message:', data.error_message);
        }

        if (data.status === 'OK' && data.results && data.results.length > 0) {
            const place = data.results[0];
            return NextResponse.json({
                place_id: place.place_id,
                name: place.name,
                formatted_address: place.formatted_address,
                geometry: place.geometry,
                rating: place.rating,
                user_ratings_total: place.user_ratings_total,
            });
        }

        // Log error details from Google API
        if (data.status !== 'OK') {
            console.error('Google API error:', data.status, data.error_message);
        }

        return NextResponse.json({ 
            error: 'No places found',
            google_status: data.status,
            google_error: data.error_message 
        }, { status: 404 });
    } catch (error) {
        console.error('Places search error:', error);
        return NextResponse.json({ error: 'Failed to search places' }, { status: 500 });
    }
}

