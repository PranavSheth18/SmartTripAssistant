import React, { useState, useEffect } from 'react'
import { LuCalendar, LuArrowRight, LuUtensils, LuBed, LuStar, LuMapPin } from 'react-icons/lu';
import { ItineraryTabsSkeleton } from './SkeletonLoader';

interface Activity {
    name: string;
    description: string;
    duration?: string;
    rating?: string;
    cost_estimate?: string;
    image_url?: string;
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

interface Itinerary {
    key_locations: {
        [key: string]: ItineraryLocation[];
    };
    trip_overview?: any;
    daily_itinerary: any;
    accommodations?: Accommodation[];
    food_recommendations?: FoodRecommendation[];
    travel_tips?: any;
    budget_estimate?: {
        total?: string;
        [key: string]: string | undefined;
    };
    transportation?: any;
    alternative_activities?: any;
}

interface ItineraryLocation {
    sequence: number;
    name: string;
    description: string;
    latitude: number;
    longitude: number;
}

interface Trip {
    id: number;
    name: string;
    initial_location_query: string;
    created_at: Date;
    updated_at: Date;
    itinerary: Itinerary;
    start_date: Date;
    end_date: Date;
    number_of_days: number;
    location: string;
}
interface ItinearyTabsProps {
    trip: Trip;
}

const ItinearyTabs = ({ trip }: ItinearyTabsProps) => {
    const [isLoading, setIsLoading] = useState(true);
    const daily_itinerary = trip.itinerary?.daily_itinerary || [];

    // Simulate loading state for smooth transition
    useEffect(() => {
        if (trip && trip.itinerary) {
            // Small delay to show skeleton briefly
            const timer = setTimeout(() => {
                setIsLoading(false);
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [trip]);

    const getActivityNames = (day: DayItinerary): string[] => {
        const names: string[] = [];

        // Get morning activities
        if (day.activities?.morning) {
            day.activities.morning.forEach(activity => {
                if (activity.name && !activity.name.toLowerCase().includes('arrival') && !activity.name.toLowerCase().includes('departure')) {
                    names.push(activity.name);
                }
            });
        }

        // Get afternoon activities
        if (day.activities?.afternoon) {
            day.activities.afternoon.forEach(activity => {
                if (activity.name) {
                    names.push(activity.name);
                }
            });
        }

        // Get evening activities
        if (day.activities?.evening) {
            day.activities.evening.forEach(activity => {
                if (activity.name && !activity.name.toLowerCase().includes('departure')) {
                    names.push(activity.name);
                }
            });
        }

        return names;
    };

    if (isLoading) {
        return <ItineraryTabsSkeleton />;
    }

    return (
        <div className="itinerary-tabs pt-10">
            <div className="itinerary-header mb-4 flex flex-col gap-2">
                <h2 className="text-2xl font-bold">Itinerary for {trip.number_of_days} days in {trip.initial_location_query}</h2>
                {trip.start_date ?
                    <div>Dates: {trip.start_date.toString().slice(0, 10)} - {trip.end_date.toString().slice(0, 10)}</div>
                    :
                    <div className="flex items-center text-sm gap-1 underline decoration-1 underline-offset-2"><LuCalendar className="text-md" /> Set departure date</div>
                }
            </div>
            <div className="tabs tabs-border w-full">
                <input
                    type="radio"
                    name={`itinerary_tabs_${trip.id}`}
                    className="tab first:pl-0 before:left-0 checked:before:bg-primary checked:before:border-primary"
                    aria-label="Overview"
                    defaultChecked
                    id={`overview_tab_${trip.id}`}
                />
                <div className="tab-content border-0 rounded-none border-t border-gray-300 dark:border-gray-600 pt-5">
                    <h3 className="text-xl font-bold mb-2">Overview</h3>
                    <div className="space-y-4">
                        {daily_itinerary && daily_itinerary.length > 0 ? daily_itinerary.map((day: DayItinerary) => {
                            const activityNames = getActivityNames(day);
                            const location = day.title.includes('→') ? day.title.split('→').map(s => s.trim()) : [trip.location];
                            return (
                                <div
                                    key={day.day}
                                    className="border rounded-md p-4 bg-gray-50 dark:bg-base-100 border-gray-300 dark:border-gray-700 hover:translate-x-1 hover:shadow-md transition-all duration-400"
                                >
                                    <div className="flex gap-1 mb-2">
                                        <span className="font-semibold">Day {String(day.day).padStart(2, '0')}:</span>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                {location.map((loc, i) => (
                                                    <React.Fragment key={i}>
                                                        <span className="font-medium">{loc}</span>
                                                        {i < location.length - 1 && (
                                                            <LuArrowRight className="text-primary" />
                                                        )}
                                                    </React.Fragment>
                                                ))}
                                            </div>
                                            {activityNames.length > 0 && (
                                                <div className="flex items-center gap-2 mt-1 flex-wrap">
                                                    {activityNames.map((name, i) => (
                                                        <React.Fragment key={i}>
                                                            <span className="text-gray-600 dark:text-gray-400">
                                                                {name}
                                                            </span>
                                                            {i < Math.min(activityNames.length, 4) - 1 && (
                                                                <LuArrowRight className="text-primary mx-1" />
                                                            )}
                                                        </React.Fragment>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        }) : (
                            <div className="text-gray-400">No itinerary data available.</div>
                        )}
                    </div>
                </div>
                {Array.from({ length: trip.number_of_days }, (_, day) => {
                    // Get activities for this day from daily_itinerary
                    const dayData = daily_itinerary?.find((d: DayItinerary) => d.day === day + 1);
                    const dayActivities = dayData?.activities;

                    return (
                        <React.Fragment key={`day_${trip.id}_${day}`}>
                            <input
                                type="radio"
                                name={`itinerary_tabs_${trip.id}`}
                                id={`day_tab_${trip.id}_${day + 1}`}
                                className="tab checked:before:bg-primary checked:before:border-primary"
                                aria-label={`Day ${day + 1}`}
                            />
                            <div className="tab-content border-0 rounded-none border-t border-gray-300 dark:border-gray-600 pt-5">
                                <h3 className="text-lg font-semibold mb-2">
                                    {dayData?.title ? `Day ${day + 1}: ${dayData.title}` : `Day ${day + 1}`}
                                </h3>

                                {/* Show activities from daily_itinerary if available */}
                                {dayActivities ? (
                                    <div className="space-y-4">
                                        {dayActivities.morning && dayActivities.morning.length > 0 && (
                                            <div>
                                                <h4 className="font-semibold mb-2 text-sm text-gray-600 dark:text-gray-400">Morning</h4>
                                                <ul className="list-disc ml-5 space-y-2">
                                                    {dayActivities.morning.map((activity: Activity, idx: number) => (
                                                        <li key={idx} className="mb-2">
                                                            <span className="font-medium">{activity.name}</span>
                                                            {activity.description && (
                                                                <div className="text-sm text-gray-500 mt-1">{activity.description}</div>
                                                            )}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        {dayActivities.afternoon && dayActivities.afternoon.length > 0 && (
                                            <div>
                                                <h4 className="font-semibold mb-2 text-sm text-gray-600 dark:text-gray-400">Afternoon</h4>
                                                <ul className="list-disc ml-5 space-y-2">
                                                    {dayActivities.afternoon.map((activity: Activity, idx: number) => (
                                                        <li key={idx} className="mb-2">
                                                            <span className="font-medium">{activity.name}</span>
                                                            {activity.description && (
                                                                <div className="text-sm text-gray-500 mt-1">{activity.description}</div>
                                                            )}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}

                                        {dayActivities.evening && dayActivities.evening.length > 0 && (
                                            <div>
                                                <h4 className="font-semibold mb-2 text-sm text-gray-600 dark:text-gray-400">Evening</h4>
                                                <ul className="list-disc ml-5 space-y-2">
                                                    {dayActivities.evening.map((activity: Activity, idx: number) => (
                                                        <li key={idx} className="mb-2">
                                                            <span className="font-medium">{activity.name}</span>
                                                            {activity.description && (
                                                                <div className="text-sm text-gray-500 mt-1">{activity.description}</div>
                                                            )}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                ) : trip.itinerary?.key_locations?.[`day_${day + 1}`]?.length > 0 ? (
                                    <ul className="list-disc ml-5">
                                        {trip.itinerary.key_locations[`day_${day + 1}`]
                                            .sort((a, b) => a.sequence - b.sequence)
                                            .map((loc, idx) => (
                                                <li key={`${day}_${loc.sequence}`} className="mb-2">
                                                    <span className="font-medium">{loc.name}</span>
                                                    {loc.description && (
                                                        <div className="text-sm text-gray-500">{loc.description}</div>
                                                    )}
                                                </li>
                                            ))}
                                    </ul>
                                ) : (
                                    <div className="text-gray-400">No activities for this day.</div>
                                )}
                            </div>
                        </React.Fragment>
                    );
                })}

                {/* Accommodations */}
                {trip.itinerary.accommodations && trip.itinerary.accommodations.length > 0 && (
                    <>
                        <input
                            type="radio"
                            name={`itinerary_tabs_${trip.id}`}
                            id={`accommodation_tab_${trip.id}`}
                            className="tab checked:before:bg-primary checked:before:border-primary"
                            aria-label="Accommodations"
                        />
                        <div className="tab-content border-0 rounded-none border-t border-gray-300 dark:border-gray-600 pt-5">
                            <h3 className="text-lg font-semibold mb-2">Accommodation Recommendations</h3>
                            <div className="mb-6 bg-base-100 dark:bg-base-800 rounded-lg p-5 border border-gray-300 dark:border-gray-600">
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                                    The following accommodations are recommended for reference. Please note that the prices are estimates and may vary.
                                </p>
                                <div className="space-y-3">
                                    {trip.itinerary.accommodations.map((acc: Accommodation) => (
                                        <div key={acc.name} className="flex items-start justify-between p-3 bg-base-200 dark:bg-base-700 rounded-lg">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h4 className="font-semibold">{acc.name}</h4>
                                                    {acc.rating && (
                                                        <div className="flex items-center gap-1">
                                                            <LuStar className="text-yellow-500 text-sm" />
                                                            <span className="text-sm">{acc.rating}</span>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-4 text-gray-600 dark:text-gray-400">
                                                    <span className="flex items-center gap-1">
                                                        <LuMapPin className="" />
                                                        {acc.location}
                                                    </span>
                                                    <span className='capitalize'>{acc.type}</span>
                                                    <span className="badge badge-outline capitalize">{acc.price_range}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* Food Recommendations */}
                {trip.itinerary.food_recommendations && trip.itinerary.food_recommendations.length > 0 && (
                    <>
                        <input
                            type="radio"
                            name={`itinerary_tabs_${trip.id}`}
                            id={`food_tab_${trip.id}`}
                            className="tab checked:before:bg-primary checked:before:border-primary"
                            aria-label="Food & Drinks"
                        />
                        <div className="tab-content border-0 rounded-none border-t border-gray-300 dark:border-gray-600 pt-5">

                            <h3 className="text-lg font-semibold mb-2">Food Recommendations</h3>
                            <div className="mb-6 bg-base-100 dark:bg-base-800 rounded-lg p-5 border border-gray-300 dark:border-gray-600">
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                                    Local specialties include various cuisines. The following restaurants are recommended for reference.
                                </p>
                                <div className="space-y-3">
                                    {trip.itinerary.food_recommendations.map((food: FoodRecommendation) => (
                                        <div key={food.name} className="p-3 bg-base-200 dark:bg-base-700 rounded-lg">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <h4 className="font-semibold mb-1">{food.name}</h4>
                                                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                                                        {food.cuisine} • {food.specialty}
                                                    </p>
                                                </div>
                                                <span className="badge badge-outline rounded">{food.price_range}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* Budget Estimate */}
                <input
                    type="radio"
                    name={`itinerary_tabs_${trip.id}`}
                    id={`budget_tab_${trip.id}`}
                    className="tab checked:before:bg-primary checked:before:border-primary"
                    aria-label="Budget"
                />
                <div className="tab-content border-0 rounded-none border-t border-gray-300 dark:border-gray-600 pt-5">
                    <h3 className="text-lg font-semibold mb-2">Budget Estimate</h3>
                    <div className="mb-6 bg-base-100 dark:bg-base-800 rounded-lg p-5 border border-gray-300 dark:border-gray-600">
                        <div className="space-y-2">
                            {Object.entries(trip.itinerary.budget_estimate || {}).map(([key, value]) => (
                                key !== 'total' && value && (
                                    <div key={key} className="flex justify-between text-sm">
                                        <span className="text-gray-600 dark:text-gray-400 capitalize">
                                            {key.replace('_', ' ')}:
                                        </span>
                                        <span className="font-medium">{value}</span>
                                    </div>
                                )
                            ))}
                            <div className="flex gap-2 justify-between font-semibold pt-3 border-t border-gray-300 dark:border-gray-700 mt-3">
                                <span>Total:</span>
                                <span className="text-primary">{trip.itinerary.budget_estimate?.total}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default ItinearyTabs