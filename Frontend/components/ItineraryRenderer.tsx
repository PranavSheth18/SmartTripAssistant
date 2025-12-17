'use client';
import React from 'react';
import { LuArrowRight, LuCheck, LuStar, LuCalendar, LuMapPin, LuUtensils, LuBed, LuInfo, LuCoins, LuThumbsUp } from 'react-icons/lu';

interface Activity {
    name: string;
    description: string;
    duration?: string;
    rating?: string;
    cost_estimate?: string;
    image_url?: string;
}

interface DayActivities {
    morning?: Activity[];
    afternoon?: Activity[];
    evening?: Activity[];
}

interface DayItinerary {
    day: number;
    date?: string;
    title: string;
    activities: DayActivities;
}

interface TripOverview {
    destination: string;
    start_date?: string;
    duration_days: number;
    summary: string;
}

interface Accommodation {
    name: string;
    type: string;
    location: string;
    price_range: string;
    rating: string;
}

interface FoodRecommendation {
    name: string;
    cuisine: string;
    specialty: string;
    price_range: string;
}

interface ItineraryData {
    trip_overview: TripOverview;
    daily_itinerary: DayItinerary[];
    accommodations?: Accommodation[];
    food_recommendations?: FoodRecommendation[];
    travel_tips?: string[];
    budget_estimate?: {
        total?: string;
        [key: string]: string | undefined;
    };
}

interface ItineraryRendererProps {
    itineraryData: ItineraryData;
}

export default function ItineraryRenderer({ itineraryData }: ItineraryRendererProps) {
    const { trip_overview, daily_itinerary, accommodations, food_recommendations, travel_tips, budget_estimate } = itineraryData;

    const formatDate = (dateString?: string) => {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        } catch {
            return dateString;
        }
    };

    const getActivityNames = (day: DayItinerary): string[] => {
        const names: string[] = [];
        if (day.activities.morning) {
            day.activities.morning.forEach(activity => {
                if (activity.name && !activity.name.toLowerCase().includes('arrival') && !activity.name.toLowerCase().includes('departure')) {
                    names.push(activity.name);
                }
            });
        }
        if (day.activities.afternoon) {
            day.activities.afternoon.forEach(activity => names.push(activity.name));
        }
        if (day.activities.evening) {
            day.activities.evening.forEach(activity => {
                if (!activity.name.toLowerCase().includes('departure')) {
                    names.push(activity.name);
                }
            });
        }
        return names;
    };

    const renderActivityCard = (activity: Activity) => {
        return (
            <div key={activity.name} className="mb-4">
                <div className="flex items-start gap-3">
                    <div className="shrink-0 mt-1">
                        <LuCheck className="text-primary text-lg" />
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-base underline decoration-1 underline-offset-2">
                                {activity.name}
                            </h4>
                            {activity.rating && (
                                <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                                    <LuThumbsUp className="text-orange-500" />
                                    <span>{activity.rating}</span>
                                </div>
                            )}
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                            {activity.description}
                        </p>
                        <div className="flex items-center gap-4 text-gray-600 dark:text-gray-400">
                            {activity.duration && (
                                <span className="flex items-center gap-1">
                                    <LuCalendar className="" />
                                    {activity.duration}
                                </span>
                            )}
                            {activity.cost_estimate && (
                                <span className="flex items-center gap-1">
                                    <LuCoins className="" />
                                    {activity.cost_estimate}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const renderDayDetails = (day: DayItinerary) => {
        const hasMorning = day.activities.morning && day.activities.morning.length > 0;
        const hasAfternoon = day.activities.afternoon && day.activities.afternoon.length > 0;
        const hasEvening = day.activities.evening && day.activities.evening.length > 0;

        return (
            <div className="space-y-6">
                {hasMorning && (
                    <div>
                        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-primary"></span>
                            Morning
                        </h3>
                        <div className="ml-2">
                            {day.activities.morning?.map(activity => renderActivityCard(activity))}
                        </div>
                    </div>
                )}

                {hasAfternoon && (
                    <div>
                        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-primary"></span>
                            Afternoon
                        </h3>
                        <div className="ml-2">
                            {day.activities.afternoon?.map(activity => renderActivityCard(activity))}
                        </div>
                    </div>
                )}

                {hasEvening && (
                    <div>
                        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-primary"></span>
                            Evening
                        </h3>
                        <div className="ml-2">
                            {day.activities.evening?.map(activity => renderActivityCard(activity))}
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="itinerary-renderer">
            {/* Header */}
            <div className="mb-6">
                <h2 className="text-2xl font-bold mb-2">
                    {trip_overview.duration_days} Days Travel Itinerary: {trip_overview.destination}
                </h2>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {trip_overview.summary}
                </p>
            </div>

            {/* Overview Section */}
            <div className="py-4 mb-6 border-b border-base-300 dark:border-gray-600">
                <h3 className="text-xl font-bold">Itinerary Overview</h3>
            </div>
            <div className="mb-8 bg-base-100 dark:bg-base-800 rounded-lg p-5 border border-gray-300 dark:border-gray-600">
                <div className="space-y-4">
                    {daily_itinerary.map((day) => {
                        const activityNames = getActivityNames(day);
                        const location = day.title.includes('→') ? day.title.split('→').map(s => s.trim()) : [trip_overview.destination];

                        return (
                            <div key={day.day} className="border-l-2 border-primary pl-4">
                                <div className="flex flex-col items-start mb-2">
                                    <span className="font-semibold"></span>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            {location.map((loc, i) => (
                                                <React.Fragment key={i}>
                                                    <span className="font-medium">Day {String(day.day).padStart(2, '0')}: {loc}</span>
                                                    {i < location.length - 1 && (
                                                        <LuArrowRight className="text-primary mx-1" />
                                                    )}
                                                </React.Fragment>
                                            ))}
                                        </div>
                                        {activityNames.length > 0 && (
                                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                {activityNames.map((name, i) => (
                                                    <React.Fragment key={i}>
                                                        <span className="text-sm text-gray-600 dark:text-gray-400">
                                                            {name}
                                                        </span>
                                                        {i < activityNames.length - 1 && (
                                                            <LuArrowRight className="text-primary" />
                                                        )}
                                                    </React.Fragment>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Daily Itinerary - Stacked Cards */}
            <div className="py-4 mb-6 border-b border-base-300 dark:border-gray-600">
                <h3 className="text-xl font-bold">Daily Itinerary</h3>
            </div>
            <div className="space-y-4 pb-4">
                {daily_itinerary.map((day) => (
                    <div
                        key={day.day}
                        className="border rounded-md p-4 pt-0 bg-gray-50 dark:bg-base-100 border-gray-300 dark:border-gray-700 hover:shadow-md transition-all duration-400"
                    >
                        <div className="-mt-px -mx-4 px-4 rounded-t-md mb-4 sticky top-0 z-10 bg-base-100 dark:bg-base-800 border-y border-gray-300 dark:border-gray-600 py-3">
                            <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-md font-bold">
                                    Day {day.day}: {day.title}
                                </h3>
                            </div>
                            {day.date && (
                                <p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
                                    <LuCalendar className="text-xs" />
                                    {formatDate(day.date)}
                                </p>
                            )}
                        </div>
                        {renderDayDetails(day)}
                    </div>
                ))}
            </div>

            {/* Travel Tips */}
            {travel_tips && travel_tips.length > 0 && (
                <>
                    <div className="py-4 mb-6 border-b border-base-300 dark:border-gray-600">
                        <h3 className="text-xl font-bold flex items-center gap-2">
                            <LuInfo className="text-primary" />
                            Travel Tips
                        </h3>
                    </div>
                    <div className="mb-6 bg-base-100 dark:bg-base-800 rounded-lg p-5 border border-gray-300 dark:border-gray-600">
                        <ul className="space-y-2 list-disc ps-4">
                            {travel_tips.map((tip) => (
                                <li key={tip} className="text-sm">
                                    <span className="text-gray-700 dark:text-gray-300">{tip}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </>
            )}
        </div>
    );
}

