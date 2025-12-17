import React from 'react';
import { LuMessageSquare, LuArrowUp } from 'react-icons/lu';

interface SkeletonProps {
  className?: string;
  width?: string;
  height?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'full' | 'none';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  width = 'w-full',
  height = 'h-4',
  rounded = 'md'
}) => {
  const roundedClass = {
    'none': '',
    'sm': 'rounded-sm',
    'md': 'rounded-md',
    'lg': 'rounded-lg',
    'full': 'rounded-full'
  }[rounded];

  return (
    <div
      className={`animate-pulse bg-gray-300 dark:bg-gray-700 ${width} ${height} ${roundedClass} ${className}`}
    />
  );
};

export const MapSkeleton: React.FC<{ height?: string }> = ({ height = '600px' }) => {
  return (
    <div className="w-full rounded-lg overflow-hidden" style={{ height }}>
      <div className="relative w-full h-full bg-gray-200 dark:bg-gray-800 animate-pulse">
        {/* Map placeholder with grid pattern */}
        <div className="absolute inset-0 opacity-20">
          <div className="grid grid-cols-4 grid-rows-4 h-full w-full">
            {Array.from({ length: 16 }).map((_, i) => (
              <div key={i} className="border border-gray-400 dark:border-gray-600" />
            ))}
          </div>
        </div>

        {/* Fake markers */}
        <div className="absolute top-1/4 left-1/3 w-8 h-8 bg-red-400 rounded-full animate-pulse" />
        <div className="absolute top-1/2 right-1/3 w-8 h-8 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
        <div className="absolute bottom-1/3 left-1/2 w-8 h-8 bg-green-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />

        {/* Loading text */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-900 px-6 py-3 rounded-lg shadow-lg">
            <div className="flex items-center gap-3">
              <div className="loading loading-spinner loading-md"></div>
              <span className="text-gray-600 dark:text-gray-400">Loading your trip locations in map...</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ItineraryTabsSkeleton: React.FC = () => {
  return (
    <div className="itinerary-tabs pt-10 animate-in fade-in duration-300">
      {/* Header skeleton */}
      <div className="itinerary-header mb-4 flex flex-col gap-2">
        <Skeleton width="w-3/4" height="h-8" />
        <Skeleton width="w-1/2" height="h-5" />
      </div>

      {/* Tabs skeleton */}
      <div className="flex gap-4 mb-4 border-b border-gray-300 dark:border-gray-600 pb-2">
        <Skeleton width="w-24" height="h-8" />
        <Skeleton width="w-20" height="h-8" />
        <Skeleton width="w-20" height="h-8" />
        <Skeleton width="w-20" height="h-8" />
      </div>

      {/* Content skeleton - Overview cards */}
      <div className="space-y-4 pt-5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="border rounded-md p-4 bg-gray-50 dark:bg-base-100 border-gray-300 dark:border-gray-700"
          >
            <div className="flex gap-2 mb-2">
              <Skeleton width="w-16" height="h-5" />
              <Skeleton width="w-48" height="h-5" />
            </div>
            <div className="flex gap-2 mt-2">
              <Skeleton width="w-32" height="h-4" />
              <Skeleton width="w-32" height="h-4" />
              <Skeleton width="w-32" height="h-4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ChatBoxSkeleton: React.FC = () => {
  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300">
      {/* Chat messages skeleton */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4">
        {/* AI message */}
        <div className="flex gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 shrink-0 animate-pulse" />
          <div className="flex-1 space-y-2">
            <Skeleton width="w-full" height="h-4" />
            <Skeleton width="w-5/6" height="h-4" />
            <Skeleton width="w-4/6" height="h-4" />
          </div>
        </div>

        {/* User message */}
        <div className="flex gap-3 justify-end">
          <div className="flex-1 space-y-2 flex flex-col items-end">
            <Skeleton width="w-2/3" height="h-4" />
            <Skeleton width="w-1/2" height="h-4" />
          </div>
          <div className="w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-700 shrink-0 animate-pulse" />
        </div>

        {/* AI message */}
        <div className="flex gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 shrink-0 animate-pulse" />
          <div className="flex-1 space-y-2">
            <Skeleton width="w-full" height="h-4" />
            <Skeleton width="w-full" height="h-4" />
            <Skeleton width="w-3/4" height="h-4" />
          </div>
        </div>
      </div>

      <form className="mt-auto">
        <div className="relative">
          <LuMessageSquare className="size-5 absolute left-3 top-[50%] translate-y-[-50%] text-gray-600 dark:text-gray-400 z-10" />
          <input
            type="text"
            className="input w-full min-h-13 h-13 rounded-full p-5 ps-10 pe-16 text-md"
            placeholder="Ask anything about your trip"
            name="location"
            id="locationInput"
            readOnly={true}
          />
          <button
            type="submit"
            className={`btn btn-circle border-black/80 dark:border-white rounded-full absolute right-2 top-[50%] translate-y-[-50%] my-auto bg-black/80 hover:bg-black dark:bg-white/80 text-white dark:text-black dark:hover:bg-white z-10`}
            disabled={true}
          >
            <LuArrowUp className="size-5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export const TripHeaderSkeleton: React.FC = () => {
  return (
    <div className="mb-8 animate-in fade-in duration-300">
      <Skeleton width="w-2/3" height="h-9" className="mb-2" />
      <Skeleton width="w-1/2" height="h-5" />
    </div>
  );
};

export const LocationCardSkeleton: React.FC = () => {
  return (
    <div className="border rounded-lg p-4 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700">
      <Skeleton width="w-full" height="h-48" className="mb-4" rounded="lg" />
      <Skeleton width="w-3/4" height="h-6" className="mb-2" />
      <Skeleton width="w-full" height="h-4" className="mb-2" />
      <Skeleton width="w-5/6" height="h-4" />
    </div>
  );
};

export const TripPageSkeleton: React.FC = () => {
  return (
    <div className="flex h-screen overflow-hidden font-sans">
      <main className="h-full w-full">
        <div className="flex h-full">
          {/* Left Panel */}
          <div className="flex-1 h-screen overflow-y-auto overflow-x-hidden p-10">
            {/* Header skeleton */}
            <TripHeaderSkeleton />

            {/* Map skeleton */}
            <MapSkeleton height="600px" />

            {/* Itinerary tabs skeleton */}
            <div className="mt-4">
              <ItineraryTabsSkeleton />
            </div>
          </div>

          {/* Right Panel - Chat */}
          <div className="w-[400px] flex flex-col h-screen p-6 pb-8 bg-base-200 border border-base-300 dark:border-gray-600 dark:bg-gray-800 rounded-2xl rounded-tr-none rounded-br-none">
            {/* Chat header skeleton */}
            <div className="flex items-center justify-between mb-4 border-b border-gray-300 dark:border-gray-600 pb-4">
              <Skeleton width="w-48" height="h-8" />
            </div>

            {/* ChatBox skeleton */}
            <ChatBoxSkeleton />
          </div>
        </div>
      </main>
    </div>
  );
};