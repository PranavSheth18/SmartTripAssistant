import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || '';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');

    if (!lat || !lng) {
        return NextResponse.json({ error: 'Lat and lng parameters are required' }, { status: 400 });
    }

    if (!GOOGLE_API_KEY) {
        console.error('GOOGLE_API_KEY is not set in environment variables');
        return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
    }

    try {
        const url = `https://maps.googleapis.com/maps/api/geocode/json?` +
            `latlng=${lat},${lng}` +
            `&language=en` +
            `&key=${GOOGLE_API_KEY}`;
        
        const response = await fetch(url);
        const data = await response.json();

        if (data.status === 'OK' && data.results && data.results.length > 0) {
            // Find the city component
            const result = data.results[0];
            const cityComponent = result.address_components.find((comp: any) => 
                comp.types.includes('locality') || comp.types.includes('administrative_area_level_1')
            );
            
            return NextResponse.json({
                city: cityComponent?.long_name || result.address_components[0]?.long_name || 'Unknown',
                formatted_address: result.formatted_address,
                place_id: result.place_id,
            });
        }

        // Return empty result instead of 404 to allow graceful handling
        return NextResponse.json({ error: 'Geocoding failed', city: null }, { status: 200 });
    } catch (error) {
        console.error('Geocoding error:', error);
        return NextResponse.json({ error: 'Failed to geocode location' }, { status: 500 });
    }
}

