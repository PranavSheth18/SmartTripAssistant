import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || '';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const input = searchParams.get('input');
    const location = searchParams.get('location'); // Optional: lat,lng for biasing results

    if (!input) {
        return NextResponse.json({ error: 'Input parameter is required' }, { status: 400 });
    }

    if (!GOOGLE_API_KEY) {
        console.error('GOOGLE_API_KEY is not set in environment variables');
        return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
    }

    try {
        let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?` +
            `input=${encodeURIComponent(input)}` +
            `&types=(regions)` +
            `&language=en` +
            `&key=${GOOGLE_API_KEY}`;
        
        if (location) {
            url += `&location=${location}&radius=50000`; // Bias results to user's location
        }
        
        const response = await fetch(url);
        const data = await response.json();

        if (data.status === 'OK' && data.predictions && data.predictions.length > 0) {
            const predictions = data.predictions.map((pred: any) => ({
                place_id: pred.place_id,
                description: pred.description,
                structured_formatting: pred.structured_formatting,
            }));
            return NextResponse.json({ predictions });
        }

        return NextResponse.json({ predictions: [] });
    } catch (error) {
        console.error('Places autocomplete error:', error);
        return NextResponse.json({ error: 'Failed to autocomplete places' }, { status: 500 });
    }
}

