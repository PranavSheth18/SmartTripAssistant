/**
 * Weather API service using Open-Meteo (free, no API key required).
 * Provides current weather, hourly forecast, and air quality data.
 */

export interface CurrentWeather {
    temperature: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    windDirection: number;
    weatherCode: number;
    isDay: boolean;
    cloudCover: number;
    visibility: number;
    uvIndex: number;
    pressure: number;
}

export interface DailyForecast {
    tempMax: number;
    tempMin: number;
    sunrise: string;
    sunset: string;
    precipitationProbability: number;
    weatherCode: number;
}

export interface ForecastDay {
    date: string;
    dayName: string;
    tempMax: number;
    tempMin: number;
    weatherCode: number;
    precipitationProbability: number;
}

export interface AirQuality {
    aqi: number;  // US AQI (0-500 scale, calculated from PM2.5/PM10)
    pm2_5: number;
    pm10: number;
    level: string;
    color: string;
}

export interface WeatherData {
    location: {
        name: string;
        latitude: number;
        longitude: number;
        timezone: string;
    };
    current: CurrentWeather;
    daily: DailyForecast;
    forecast: ForecastDay[];  // 7-day forecast
    airQuality: AirQuality | null;
}

// WMO Weather interpretation codes
// https://open-meteo.com/en/docs
export const WEATHER_CODES: Record<number, { description: string; icon: string }> = {
    0: { description: 'Clear sky', icon: 'clear' },
    1: { description: 'Mainly clear', icon: 'mostly-clear' },
    2: { description: 'Partly cloudy', icon: 'partly-cloudy' },
    3: { description: 'Overcast', icon: 'cloudy' },
    45: { description: 'Foggy', icon: 'fog' },
    48: { description: 'Depositing rime fog', icon: 'fog' },
    51: { description: 'Light drizzle', icon: 'drizzle' },
    53: { description: 'Moderate drizzle', icon: 'drizzle' },
    55: { description: 'Dense drizzle', icon: 'drizzle' },
    56: { description: 'Freezing drizzle', icon: 'freezing-drizzle' },
    57: { description: 'Dense freezing drizzle', icon: 'freezing-drizzle' },
    61: { description: 'Slight rain', icon: 'rain' },
    63: { description: 'Moderate rain', icon: 'rain' },
    65: { description: 'Heavy rain', icon: 'heavy-rain' },
    66: { description: 'Freezing rain', icon: 'freezing-rain' },
    67: { description: 'Heavy freezing rain', icon: 'freezing-rain' },
    71: { description: 'Slight snow', icon: 'snow' },
    73: { description: 'Moderate snow', icon: 'snow' },
    75: { description: 'Heavy snow', icon: 'heavy-snow' },
    77: { description: 'Snow grains', icon: 'snow' },
    80: { description: 'Slight rain showers', icon: 'showers' },
    81: { description: 'Moderate rain showers', icon: 'showers' },
    82: { description: 'Violent rain showers', icon: 'heavy-showers' },
    85: { description: 'Slight snow showers', icon: 'snow-showers' },
    86: { description: 'Heavy snow showers', icon: 'snow-showers' },
    95: { description: 'Thunderstorm', icon: 'thunderstorm' },
    96: { description: 'Thunderstorm with hail', icon: 'thunderstorm-hail' },
    99: { description: 'Thunderstorm with heavy hail', icon: 'thunderstorm-hail' },
};

function getAQILevel(aqi: number): { level: string; color: string } {
    if (aqi <= 50) return { level: 'Good', color: '#4CAF50' };
    if (aqi <= 100) return { level: 'Moderate', color: '#FFEB3B' };
    if (aqi <= 150) return { level: 'Unhealthy for Sensitive', color: '#FF9800' };
    if (aqi <= 200) return { level: 'Unhealthy', color: '#F44336' };
    if (aqi <= 300) return { level: 'Very Unhealthy', color: '#9C27B0' };
    return { level: 'Hazardous', color: '#4A148C' };
}

/**
 * Calculate US AQI from PM2.5 concentration (μg/m³)
 * Based on US EPA AQI breakpoints - works globally
 * https://www.airnow.gov/aqi/aqi-calculator-concentration/
 */
function calculateAQIFromPM25(pm25: number): number {
    if (pm25 < 0) return 0;
    
    // US EPA breakpoints for PM2.5 (24-hour average, but used for current too)
    const breakpoints = [
        { cLow: 0, cHigh: 12.0, iLow: 0, iHigh: 50 },       // Good
        { cLow: 12.1, cHigh: 35.4, iLow: 51, iHigh: 100 },  // Moderate
        { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 }, // Unhealthy for Sensitive
        { cLow: 55.5, cHigh: 150.4, iLow: 151, iHigh: 200 },// Unhealthy
        { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },// Very Unhealthy
        { cLow: 250.5, cHigh: 500.4, iLow: 301, iHigh: 500 },// Hazardous
    ];
    
    for (const bp of breakpoints) {
        if (pm25 >= bp.cLow && pm25 <= bp.cHigh) {
            // Linear interpolation formula
            const aqi = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (pm25 - bp.cLow) + bp.iLow;
            return Math.round(aqi);
        }
    }
    
    // Above 500.4 μg/m³ - cap at 500
    return 500;
}

/**
 * Calculate US AQI from PM10 concentration (μg/m³)
 * Based on US EPA AQI breakpoints
 */
function calculateAQIFromPM10(pm10: number): number {
    if (pm10 < 0) return 0;
    
    const breakpoints = [
        { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
        { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
        { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
        { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
        { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
        { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
    ];
    
    for (const bp of breakpoints) {
        if (pm10 >= bp.cLow && pm10 <= bp.cHigh) {
            const aqi = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (pm10 - bp.cLow) + bp.iLow;
            return Math.round(aqi);
        }
    }
    
    return 500;
}

/**
 * Geocode a location name to coordinates using Open-Meteo's geocoding API
 */
export async function geocodeLocation(locationName: string): Promise<{ lat: number; lon: number; name: string } | null> {
    try {
        const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(locationName)}&count=1&language=en&format=json`
        );
        const data = await response.json();

        if (data.results && data.results.length > 0) {
            const result = data.results[0];
            return {
                lat: result.latitude,
                lon: result.longitude,
                name: result.name + (result.country ? `, ${result.country}` : ''),
            };
        }
        return null;
    } catch (error) {
        console.error('Geocoding error:', error);
        return null;
    }
}

/**
 * Fetch current weather and daily forecast for a location
 */
export async function fetchWeather(lat: number, lon: number, locationName?: string): Promise<WeatherData | null> {
    try {
        // Fetch weather data - request 7 days
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?` +
            `latitude=${lat}&longitude=${lon}` +
            `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,surface_pressure,visibility` +
            `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max` +
            `&forecast_days=7` +
            `&timezone=auto`;

        const weatherResponse = await fetch(weatherUrl);
        const weatherData = await weatherResponse.json();

        if (!weatherData.current) {
            return null;
        }

        // Fetch air quality data
        let airQuality: AirQuality | null = null;
        try {
            const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?` +
                `latitude=${lat}&longitude=${lon}` +
                `&current=european_aqi,pm10,pm2_5`;

            const aqResponse = await fetch(aqUrl);
            const aqData = await aqResponse.json();

            if (aqData.current) {
                const pm25 = aqData.current.pm2_5;
                const pm10 = aqData.current.pm10;
                
                // Calculate AQI from PM2.5 (primary) and PM10 (secondary)
                // Use the HIGHER value as per US EPA standard
                let usAqi = 0;
                
                if (pm25 !== undefined && pm25 !== null && pm25 >= 0) {
                    usAqi = calculateAQIFromPM25(pm25);
                }
                
                if (pm10 !== undefined && pm10 !== null && pm10 >= 0) {
                    const pm10Aqi = calculateAQIFromPM10(pm10);
                    usAqi = Math.max(usAqi, pm10Aqi);
                }
                
                // Ensure valid range
                usAqi = Math.min(Math.max(usAqi, 0), 500);
                
                const aqiInfo = getAQILevel(usAqi);

                airQuality = {
                    aqi: usAqi,
                    pm2_5: pm25 || 0,
                    pm10: pm10 || 0,
                    level: aqiInfo.level,
                    color: aqiInfo.color,
                };
            }
        } catch (aqError) {
            console.warn('Failed to fetch air quality:', aqError);
        }

        const current = weatherData.current;
        const daily = weatherData.daily;

        // Build 7-day forecast
        const forecast: ForecastDay[] = [];
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        
        if (daily.time && Array.isArray(daily.time)) {
            for (let i = 0; i < 7 && i < daily.time.length; i++) {
                const date = new Date(daily.time[i]);
                forecast.push({
                    date: daily.time[i],
                    dayName: i === 0 ? 'Today' : dayNames[date.getDay()],
                    tempMax: Math.round(daily.temperature_2m_max[i]),
                    tempMin: Math.round(daily.temperature_2m_min[i]),
                    weatherCode: daily.weather_code[i],
                    precipitationProbability: daily.precipitation_probability_max[i] || 0,
                });
            }
        }

        return {
            location: {
                name: locationName || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
                latitude: lat,
                longitude: lon,
                timezone: weatherData.timezone || 'UTC',
            },
            current: {
                temperature: Math.round(current.temperature_2m),
                feelsLike: Math.round(current.apparent_temperature),
                humidity: current.relative_humidity_2m,
                windSpeed: Math.round(current.wind_speed_10m),
                windDirection: current.wind_direction_10m,
                weatherCode: current.weather_code,
                isDay: current.is_day === 1,
                cloudCover: current.cloud_cover,
                visibility: Math.round((current.visibility || 10000) / 1000), // km
                uvIndex: daily.uv_index_max?.[0] || 0,
                pressure: Math.round(current.surface_pressure),
            },
            daily: {
                tempMax: Math.round(daily.temperature_2m_max[0]),
                tempMin: Math.round(daily.temperature_2m_min[0]),
                sunrise: daily.sunrise[0],
                sunset: daily.sunset[0],
                precipitationProbability: daily.precipitation_probability_max[0] || 0,
                weatherCode: daily.weather_code[0],
            },
            forecast,
            airQuality,
        };
    } catch (error) {
        console.error('Weather fetch error:', error);
        return null;
    }
}

/**
 * Fetch weather for a location by name
 */
export async function fetchWeatherByLocation(locationName: string): Promise<WeatherData | null> {
    const geo = await geocodeLocation(locationName);
    if (!geo) return null;
    return fetchWeather(geo.lat, geo.lon, geo.name);
}