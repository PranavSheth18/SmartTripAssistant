'use client';
import React, { useState } from 'react';
import {
    WiDaySunny,
    WiNightClear,
    WiDayCloudy,
    WiNightAltCloudy,
    WiCloudy,
    WiFog,
    WiSprinkle,
    WiRain,
    WiRainMix,
    WiSnow,
    WiSnowflakeCold,
    WiShowers,
    WiThunderstorm,
    WiHail,
    WiHumidity,
    WiStrongWind,
    WiSunrise,
    WiSunset,
    WiRaindrop,
    WiCloudUp,
} from 'react-icons/wi';
import { LuEye, LuThermometer, LuChevronRight, LuX } from 'react-icons/lu';
import styles from './WeatherWidget.module.css';
import { WeatherData, WEATHER_CODES } from '@/lib/weatherApi';

interface WeatherWidgetProps {
    weather: WeatherData | null;
    isLoading?: boolean;
}

// Map weather codes to icons
const getWeatherIcon = (code: number, isDay: boolean, size: number = 64) => {
    const iconProps = { size, className: styles.weatherIcon };

    // Clear
    if (code === 0) return isDay ? <WiDaySunny {...iconProps} /> : <WiNightClear {...iconProps} />;
    // Mainly clear
    if (code === 1) return isDay ? <WiDaySunny {...iconProps} /> : <WiNightClear {...iconProps} />;
    // Partly cloudy
    if (code === 2) return isDay ? <WiDayCloudy {...iconProps} /> : <WiNightAltCloudy {...iconProps} />;
    // Overcast
    if (code === 3) return <WiCloudy {...iconProps} />;
    // Fog
    if (code === 45 || code === 48) return <WiFog {...iconProps} />;
    // Drizzle
    if (code >= 51 && code <= 55) return <WiSprinkle {...iconProps} />;
    // Freezing drizzle
    if (code === 56 || code === 57) return <WiRainMix {...iconProps} />;
    // Rain
    if (code >= 61 && code <= 65) return <WiRain {...iconProps} />;
    // Freezing rain
    if (code === 66 || code === 67) return <WiRainMix {...iconProps} />;
    // Snow
    if (code >= 71 && code <= 77) return <WiSnow {...iconProps} />;
    // Rain showers
    if (code >= 80 && code <= 82) return <WiShowers {...iconProps} />;
    // Snow showers
    if (code === 85 || code === 86) return <WiSnowflakeCold {...iconProps} />;
    // Thunderstorm
    if (code === 95) return <WiThunderstorm {...iconProps} />;
    // Thunderstorm with hail
    if (code === 96 || code === 99) return <WiHail {...iconProps} />;

    return <WiDaySunny {...iconProps} />;
};

// Get gradient based on weather and time
const getWeatherGradient = (code: number, isDay: boolean): string => {
    if (!isDay) {
        return 'linear-gradient(135deg, #1e3a5f 0%, #0d1b2a 100%)';
    }

    // Clear/Sunny
    if (code <= 1) return 'linear-gradient(135deg, #56CCF2 0%, #2F80ED 100%)';
    // Partly cloudy
    if (code === 2) return 'linear-gradient(135deg, #74b9ff 0%, #0984e3 100%)';
    // Cloudy
    if (code === 3) return 'linear-gradient(135deg, #b2bec3 0%, #636e72 100%)';
    // Fog
    if (code === 45 || code === 48) return 'linear-gradient(135deg, #dfe6e9 0%, #b2bec3 100%)';
    // Rain/Drizzle
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
        return 'linear-gradient(135deg, #6c7a89 0%, #2c3e50 100%)';
    }
    // Snow
    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
        return 'linear-gradient(135deg, #dfe6e9 0%, #b2bec3 100%)';
    }
    // Thunderstorm
    if (code >= 95) return 'linear-gradient(135deg, #4a4a4a 0%, #1a1a2e 100%)';

    return 'linear-gradient(135deg, #56CCF2 0%, #2F80ED 100%)';
};

const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
};

const getWindDirection = (deg: number) => {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(deg / 45) % 8;
    return directions[index];
};

const AQI_SEGMENTS = [
    { max: 50, label: 'Good', color: '#4CAF50' },
    { max: 100, label: 'Moderate', color: '#FFEB3B' },
    { max: 150, label: 'Poor', color: '#FF9800' },
    { max: 200, label: 'Unhealthy', color: '#F44336' },
    { max: 300, label: 'Severe', color: '#9C27B0' },
    { max: 500, label: 'Hazardous', color: '#7B1FA2' },
];

const AQIIndicator: React.FC<{ aqi: number; level: string; color: string }> = ({ aqi }) => {
    // Calculate position percentage (0-500 scale mapped to 0-100%)
    const getMarkerPosition = () => {
        if (aqi <= 0) return 0;
        if (aqi >= 500) return 100;

        // Map AQI to percentage based on segments
        // 0-50: 0-16.67%, 50-100: 16.67-33.33%, etc.
        const segmentWidth = 100 / 6;

        if (aqi <= 50) return (aqi / 50) * segmentWidth;
        if (aqi <= 100) return segmentWidth + ((aqi - 50) / 50) * segmentWidth;
        if (aqi <= 150) return segmentWidth * 2 + ((aqi - 100) / 50) * segmentWidth;
        if (aqi <= 200) return segmentWidth * 3 + ((aqi - 150) / 50) * segmentWidth;
        if (aqi <= 300) return segmentWidth * 4 + ((aqi - 200) / 100) * segmentWidth;
        return segmentWidth * 5 + ((aqi - 300) / 200) * segmentWidth;
    };

    const getCurrentLevel = () => {
        for (const segment of AQI_SEGMENTS) {
            if (aqi <= segment.max) return segment;
        }
        return AQI_SEGMENTS[AQI_SEGMENTS.length - 1];
    };

    const currentLevel = getCurrentLevel();
    const markerPosition = getMarkerPosition();

    return (
        <div className={styles.aqiContainer}>
            {/* Labels row */}
            <div className={styles.aqiLabels}>
                {AQI_SEGMENTS.map((segment, index) => (
                    <span
                        key={segment.label}
                        className={`${styles.aqiLabel} ${aqi <= segment.max && (index === 0 || aqi > AQI_SEGMENTS[index - 1].max) ? styles.aqiLabelActive : ''}`}
                    >
                        {segment.label}
                    </span>
                ))}
            </div>

            {/* Gradient bar with marker */}
            <div className={styles.aqiBarWrapper}>
                <div className={styles.aqiGradientBar}>
                    {/* Marker */}
                    <div
                        className={styles.aqiMarker}
                        style={{ left: `${markerPosition}%` }}
                    >
                        <div className={styles.aqiMarkerDot}></div>
                    </div>
                </div>
            </div>

            {/* Numbers row */}
            <div className={styles.aqiNumbers}>
                <span>0</span>
                <span>50</span>
                <span>100</span>
                <span>150</span>
                <span>200</span>
                <span>300</span>
                <span>301+</span>
            </div>

            {/* Current AQI value */}
            <div className={styles.aqiCurrentValue}>
                <span className={styles.aqiValueBig} style={{ color: currentLevel.color }}>{aqi}</span>
                <span className={styles.aqiLevelText} style={{ color: currentLevel.color }}>{currentLevel.label}</span>
            </div>
        </div>
    );
};

const WeatherWidget: React.FC<WeatherWidgetProps> = ({ weather, isLoading = false }) => {
    const [showDetailed, setShowDetailed] = useState(false);

    if (isLoading) {
        return (
            <div className={styles.compactWidget}>
                <div className={styles.compactSkeleton}>
                    <div className={styles.skeletonTemp}></div>
                    <div className={styles.skeletonForecast}></div>
                </div>
            </div>
        );
    }

    if (!weather || !weather.current || !weather.daily) {
        return (
            <div className={styles.compactWidget}>
                <div className={styles.emptyState}>
                    <WiCloudUp size={32} />
                    <p>Weather unavailable</p>
                </div>
            </div>
        );
    }

    const { current, daily, forecast = [], airQuality, location } = weather;
    const weatherInfo = WEATHER_CODES[current.weatherCode] || WEATHER_CODES[0];
    const gradient = getWeatherGradient(current.weatherCode, current.isDay);

    return (
        <>
            {/* Compact Widget */}
            <div
                className={styles.compactWidget}
                style={{ background: gradient }}
            >
                <div className={styles.compactContent}>
                    {/* Current Weather - Left Side */}
                    <div className={styles.compactMain}>
                        <div className={styles.compactTemp}>
                            <span className={styles.compactTempValue}>{current.temperature}°</span>
                        </div>
                        <div className="flex gap-2 items-center">
                            <div className={styles.compactIcon}>
                                {getWeatherIcon(current.weatherCode, current.isDay, 48)}
                            </div>
                            <div className={styles.compactCondition}>
                                <span className={styles.compactConditionText}>{weatherInfo.description}</span>
                            </div>
                        </div>
                    </div>

                    {/* 4-Day Forecast - Right Side */}
                    {forecast && forecast.length > 1 && (
                        <div className={styles.compactForecast}>
                            {forecast.slice(1, 5).map((day, index) => (
                                <div key={index} className={styles.forecastDay}>
                                    <span className={styles.dayName}>{day.dayName}</span>
                                    <div className={styles.dayIcon}>
                                        {getWeatherIcon(day.weatherCode, true, 32)}
                                    </div>
                                    <div className={styles.dayTemp}>
                                        <span className={styles.dayHigh}>{day.tempMax}°</span>
                                        <span className={styles.dayLow}>{day.tempMin}°</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* See Details Button */}
                <button
                    className={styles.detailsButton}
                    onClick={() => setShowDetailed(true)}
                >
                    <span>See in Detail</span>
                    <LuChevronRight size={16} />
                </button>
            </div>

            {/* Detailed Modal */}
            {showDetailed && (
                <div className={styles.modalOverlay} onClick={() => setShowDetailed(false)}>
                    <div
                        className={styles.modalContent}
                        onClick={(e) => e.stopPropagation()}
                        style={{ background: gradient }}
                    >
                        {/* Close Button */}
                        <button
                            className={styles.closeButton}
                            onClick={() => setShowDetailed(false)}
                        >
                            <LuX size={24} />
                        </button>

                        {/* Decorative background */}
                        <div className={styles.bgDecor}>
                            <div className={styles.bgCircle1}></div>
                            <div className={styles.bgCircle2}></div>
                        </div>

                        <div className={styles.modalInner}>
                            {/* Location */}
                            <div className={styles.locationBar}>
                                <span className={styles.locationName}>{location.name}</span>
                            </div>

                            {/* Current Weather */}
                            <div className={styles.mainSection}>
                                <div className={styles.tempSection}>
                                    <div className={styles.currentTemp}>
                                        <span className={styles.tempValue}>{current.temperature}</span>
                                        <span className={styles.tempUnit}>°C</span>
                                    </div>
                                    <div className={styles.tempRange}>
                                        <span className={styles.tempHigh}>↑ {daily.tempMax}°</span>
                                        <span className={styles.tempLow}>↓ {daily.tempMin}°</span>
                                    </div>
                                    <div className={styles.feelsLike}>
                                        <LuThermometer size={16} />
                                        <span>Feels like {current.feelsLike}°</span>
                                    </div>
                                </div>

                                <div className={styles.iconSection}>
                                    <div className={styles.iconWrapper}>
                                        {getWeatherIcon(current.weatherCode, current.isDay, 72)}
                                    </div>
                                    <span className={styles.conditionText}>{weatherInfo.description}</span>
                                </div>
                            </div>

                            {/* 7-Day Forecast */}
                            {forecast && forecast.length > 0 && (
                                <div className={styles.weeklyForecast}>
                                    <h3 className={styles.forecastTitle}>7-Day Forecast</h3>
                                    <div className={styles.forecastList}>
                                        {forecast.map((day, index) => (
                                            <div key={index} className={styles.forecastItem}>
                                                <span className={styles.itemDay}>{day.dayName}</span>
                                                <div className={styles.itemIcon}>
                                                    {getWeatherIcon(day.weatherCode, true, 40)}
                                                </div>
                                                <div className={styles.itemRain}>
                                                    <WiRaindrop size={26} />
                                                    <span>{day.precipitationProbability}%</span>
                                                </div>
                                                <div className={styles.itemTemps}>
                                                    <span className={styles.itemHigh}>{day.tempMax}°</span>
                                                    <span className={styles.itemLow}>{day.tempMin}°</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Details Grid */}
                            <div className={styles.detailsGrid}>
                                <div className={styles.detailCard}>
                                    <WiHumidity className={styles.detailIcon} size={24} />
                                    <div className={styles.detailInfo}>
                                        <span className={styles.detailValue}>{current.humidity}%</span>
                                        <span className={styles.detailLabel}>Humidity</span>
                                    </div>
                                </div>
                                <div className={styles.detailCard}>
                                    <WiStrongWind className={styles.detailIcon} size={24} />
                                    <div className={styles.detailInfo}>
                                        <span className={styles.detailValue}>{current.windSpeed} km/h</span>
                                        <span className={styles.detailLabel}>{getWindDirection(current.windDirection)}</span>
                                    </div>
                                </div>
                                <div className={styles.detailCard}>
                                    <WiRaindrop className={styles.detailIcon} size={24} />
                                    <div className={styles.detailInfo}>
                                        <span className={styles.detailValue}>{daily.precipitationProbability}%</span>
                                        <span className={styles.detailLabel}>Rain Chance</span>
                                    </div>
                                </div>
                                <div className={styles.detailCard}>
                                    <LuEye className={styles.detailIcon} size={20} />
                                    <div className={styles.detailInfo}>
                                        <span className={styles.detailValue}>{current.visibility} km</span>
                                        <span className={styles.detailLabel}>Visibility</span>
                                    </div>
                                </div>
                            </div>

                            {/* Sun times */}
                            <div className={styles.sunTimes}>
                                <div className={styles.sunItem}>
                                    <WiSunrise size={28} className={styles.sunriseIcon} />
                                    <div className={styles.sunInfo}>
                                        <span className={styles.sunLabel}>Sunrise</span>
                                        <span className={styles.sunTime}>{formatTime(daily.sunrise)}</span>
                                    </div>
                                </div>
                                <div className={styles.sunDivider}></div>
                                <div className={styles.sunItem}>
                                    <WiSunset size={28} className={styles.sunsetIcon} />
                                    <div className={styles.sunInfo}>
                                        <span className={styles.sunLabel}>Sunset</span>
                                        <span className={styles.sunTime}>{formatTime(daily.sunset)}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Air Quality */}
                            {airQuality && (
                                <AQIIndicator
                                    aqi={airQuality.aqi}
                                    level={airQuality.level}
                                    color={airQuality.color}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default WeatherWidget;