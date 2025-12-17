import { NextRequest, NextResponse } from 'next/server';

const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY || '';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const photoReference = searchParams.get('photo_reference');
    const maxWidth = searchParams.get('maxwidth') || '400';

    if (!photoReference) {
        return NextResponse.json({ error: 'photo_reference parameter is required' }, { status: 400 });
    }

    if (!GOOGLE_API_KEY) {
        return NextResponse.json({ error: 'Google API key not configured' }, { status: 500 });
    }

    try {
        // Fetch the photo from Google and proxy it
        const photoUrl = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${maxWidth}&photo_reference=${photoReference}&key=${GOOGLE_API_KEY}`;
        
        const response = await fetch(photoUrl, {
            redirect: 'follow',
        });

        if (!response.ok) {
            return NextResponse.json({ error: 'Failed to fetch photo from Google' }, { status: response.status });
        }

        // Get the image data
        const imageBuffer = await response.arrayBuffer();
        const contentType = response.headers.get('content-type') || 'image/jpeg';

        // Return the image with proper headers
        return new NextResponse(imageBuffer, {
            status: 200,
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=31536000, immutable',
            },
        });
    } catch (error) {
        console.error('Photo fetch error:', error);
        return NextResponse.json({ error: 'Failed to fetch photo' }, { status: 500 });
    }
}



