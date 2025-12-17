"use client";
import React, { useState } from 'react';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';

interface DateRangeCalendarProps {
    startDate: string;
    endDate: string;
    onStartDateChange: (date: string) => void;
    onEndDateChange: (date: string) => void;
}

const DateRangeCalendar: React.FC<DateRangeCalendarProps> = ({
    startDate,
    endDate,
    onStartDateChange,
    onEndDateChange,
}) => {
    const today = new Date();
    const [currentMonth1, setCurrentMonth1] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
    const [currentMonth2, setCurrentMonth2] = useState(new Date(today.getFullYear(), today.getMonth() + 1, 1));
    const [hoverDate, setHoverDate] = useState<string | null>(null);

    const getDaysInMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    };

    const getFirstDayOfMonth = (date: Date) => {
        return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    };

    const formatDate = (date: Date) => {
        return date.toISOString().split('T')[0];
    };

    const isDateInRange = (date: string) => {
        if (!startDate || !endDate) return false;
        return date >= startDate && date <= endDate;
    };

    const isDateSelected = (date: string) => {
        return date === startDate || date === endDate;
    };

    const isDateDisabled = (date: Date) => {
        return date < new Date(today.getFullYear(), today.getMonth(), today.getDate());
    };

    const handleDateClick = (date: Date) => {
        const dateStr = formatDate(date);
        if (isDateDisabled(date)) return;

        if (!startDate || (startDate && endDate)) {
            onStartDateChange(dateStr);
            onEndDateChange('');
        } else if (startDate && !endDate) {
            if (dateStr < startDate) {
                onEndDateChange(startDate);
                onStartDateChange(dateStr);
            } else {
                onEndDateChange(dateStr);
            }
        }
    };

    const renderCalendar = (monthDate: Date, isFirst: boolean) => {
        const daysInMonth = getDaysInMonth(monthDate);
        const firstDay = getFirstDayOfMonth(monthDate);
        const days = [];
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        // Previous month's days
        const prevMonth = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
        const daysInPrevMonth = getDaysInMonth(prevMonth);
        for (let i = firstDay - 1; i >= 0; i--) {
            const date = new Date(prevMonth.getFullYear(), prevMonth.getMonth(), daysInPrevMonth - i);
            days.push({ date, isCurrentMonth: false });
        }

        for (let i = 1; i <= daysInMonth; i++) {
            const date = new Date(monthDate.getFullYear(), monthDate.getMonth(), i);
            days.push({ date, isCurrentMonth: true });
        }

        const remainingDays = 42 - days.length;
        for (let i = 1; i <= remainingDays; i++) {
            const date = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, i);
            days.push({ date, isCurrentMonth: false });
        }

        return (
            <div className="flex-1">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-lg">{monthNames[monthDate.getMonth()]} {monthDate.getFullYear()}</h3>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                const newDate = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
                                if (isFirst) {
                                    setCurrentMonth1(newDate);
                                    setCurrentMonth2(new Date(newDate.getFullYear(), newDate.getMonth() + 1, 1));
                                } else {
                                    setCurrentMonth2(newDate);
                                    setCurrentMonth1(new Date(newDate.getFullYear(), newDate.getMonth() - 1, 1));
                                }
                            }}
                            className="btn btn-sm btn-circle btn-ghost"
                        >
                            <LuChevronLeft className="size-5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                const newDate = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
                                if (isFirst) {
                                    setCurrentMonth1(newDate);
                                    setCurrentMonth2(new Date(newDate.getFullYear(), newDate.getMonth() + 1, 1));
                                } else {
                                    setCurrentMonth2(newDate);
                                    setCurrentMonth1(new Date(newDate.getFullYear(), newDate.getMonth() - 1, 1));
                                }
                            }}
                            className="btn btn-sm btn-circle btn-ghost"
                        >
                            <LuChevronRight className="size-5" />
                        </button>
                    </div>
                </div>
                <div className="grid grid-cols-7 gap-1">
                    {dayNames.map(day => (
                        <div key={day} className="text-center text-xs font-medium text-gray-500 dark:text-gray-400 p-2">
                            {day}
                        </div>
                    ))}
                    {days.map(({ date, isCurrentMonth }, idx) => {
                        const dateStr = formatDate(date);
                        const disabled = isDateDisabled(date);
                        const selected = isDateSelected(dateStr);
                        const inRange = isDateInRange(dateStr);
                        const isHovered = hoverDate && dateStr >= startDate && dateStr <= hoverDate && startDate && !endDate;

                        return (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => handleDateClick(date)}
                                onMouseEnter={() => setHoverDate(dateStr)}
                                disabled={disabled || !isCurrentMonth}
                                className={`
                                    aspect-square p-2 text-sm rounded-lg transition-all
                                    ${!isCurrentMonth ? 'text-gray-300 dark:text-gray-600' : ''}
                                    ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700'}
                                    ${selected ? 'bg-primary text-primary-content font-semibold' : ''}
                                    ${inRange && !selected ? 'bg-primary/20 text-primary' : ''}
                                    ${isHovered && !selected ? 'bg-primary/10' : ''}
                                `}
                            >
                                {date.getDate()}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <div className="flex gap-6">
            {renderCalendar(currentMonth1, true)}
            {renderCalendar(currentMonth2, false)}
        </div>
    );
};

export default DateRangeCalendar;

