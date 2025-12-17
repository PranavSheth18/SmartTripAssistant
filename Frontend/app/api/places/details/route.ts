import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || '';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const placeId = searchParams.get('place_id');

    if (!placeId) {
        return NextResponse.json({ error: 'place_id parameter is required' }, { status: 400 });
    }

    if (!GOOGLE_API_KEY) {
        console.error('GOOGLE_API_KEY is not set in environment variables');
        return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
    }

    try {
        // Include language parameter and request reviews
        const url = `https://maps.googleapis.com/maps/api/place/details/json?` +
            `place_id=${placeId}` +
            `&fields=place_id,name,formatted_address,rating,user_ratings_total,reviews,geometry,url,photos,types` +
            `&language=en` +
            `&reviews_no_translations=false` +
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
        
        if (data.status === 'OK' && data.result) {
            return NextResponse.json(data.result);
        }

        // Log error details from Google API
        if (data.status !== 'OK') {
            console.error('Google API error:', data.status, data.error_message);
        }

        return NextResponse.json({ 
            error: 'Place not found', 
            google_status: data.status,
            google_error: data.error_message 
        }, { status: 404 });
    } catch (error) {
        console.error('Place details error:', error);
        return NextResponse.json({ error: 'Failed to fetch place details' }, { status: 500 });
    }
}

