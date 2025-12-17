// Unsplash API utility functions
// Documentation: https://unsplash.com/documentation

// Get the Unsplash API key from environment variables
// In production, this should be set in .env.local file
// You must register an application at https://unsplash.com/oauth/applications
const UNSPLASH_ACCESS_KEY = process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY || '';

// Demo API key for testing - Replace with your own key from Unsplash Developer account
// This is a temporary key for demo purposes only and has very limited quota
const DEMO_ACCESS_KEY = 'to8jmHZg1MqlKWc6HwqYZswE_gXM69iaLUtjFWIix2w';

interface UnsplashImage {
  id: string;
  urls: {
    raw: string;
    full: string;
    regular: string;
    small: string;
    thumb: string;
  };
  alt_description: string | null;
  description: string | null;
  user: {
    name: string;
    username: string;
  };
}

/**
 * Search for images on Unsplash
 * @param query Search query
 * @param count Number of images to return
 * @returns Array of image objects or null if API call fails
 */
export async function searchUnsplashImages(query: string, count: number = 1): Promise<UnsplashImage[] | null> {
  try {
    // If no user-provided API key is set, use the demo key
    const apiKey = UNSPLASH_ACCESS_KEY || DEMO_ACCESS_KEY;
    
    // If no API key is available at all, use a static image
    if (!apiKey) {
      // Return a dummy object with placeholder images
      return Array(count).fill(null).map((_, i) => ({
        id: `dummy-${i}-${query}`,
        urls: {
          raw: `https://images.unsplash.com/photo-1516738901171-8eb4fc13bd20?q=80&w=800&auto=format`,
          full: `https://images.unsplash.com/photo-1516738901171-8eb4fc13bd20?q=80&w=1200&auto=format`,
          regular: `https://images.unsplash.com/photo-1516738901171-8eb4fc13bd20?q=80&w=800&auto=format`,
          small: `https://images.unsplash.com/photo-1516738901171-8eb4fc13bd20?q=80&w=400&auto=format`,
          thumb: `https://images.unsplash.com/photo-1516738901171-8eb4fc13bd20?q=80&w=200&auto=format`,
        },
        alt_description: `Image of ${query}`,
        description: null,
        user: {
          name: 'Unsplash',
          username: 'unsplash',
        },
      }));
    }

    // Always use the search endpoint for more relevant results to the specific query
    // This ensures we get images related to the specific location
    const endpoint = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=${count}&order_by=relevant`;
        
    const response = await fetch(endpoint, {
      headers: {
        'Authorization': `Client-ID ${apiKey}`,
        'Accept-Version': 'v1',
      },
    });

    if (!response.ok) {
      console.error('Unsplash API error:', await response.text());
      return null;
    }

    const data = await response.json();
    
    // Handle different response formats
    if (Array.isArray(data)) {
      // Direct array response
      return data;
    } else if (data.results && Array.isArray(data.results)) {
      // Search endpoint returns results in a nested property
      if (data.results.length === 0) {
        return await searchUnsplashImages('travel landmark', count);
      }
      return data.results;
    } else {
      console.error('Unexpected Unsplash API response format:', data);
      return null;
    }
  } catch (error) {
    console.error('Error fetching Unsplash images:', error);
    return null;
  }
}

/**
 * Get a single image URL from Unsplash
 * @param query Search query
 * @returns URL of an image or fallback URL if API call fails
 */
export async function getUnsplashImageUrl(query: string): Promise<string> {
  try {
    const images = await searchUnsplashImages(query, 1);
    if (images && images.length > 0) {
      return images[0].urls.regular;
    }
    // Fallback to a static Unsplash image if API call fails
    return `https://images.unsplash.com/photo-1516738901171-8eb4fc13bd20?q=80&w=800&auto=format`;
  } catch (error) {
    console.error('Error getting Unsplash image URL:', error);
    return `https://images.unsplash.com/photo-1516738901171-8eb4fc13bd20?q=80&w=800&auto=format`;
  }
}
