'use client';

import { useEffect, useState, useRef, useCallback } from 'react';

interface ResizablePanelsProps {
    leftPanel: React.ReactNode;
    rightPanel: React.ReactNode;
    minRightWidth: number;
    maxRightWidth: number;
    defaultRightWidth: number;
    storageKey: string;
    className?: string;
}

export default function ResizablePanels({
    leftPanel,
    rightPanel,
    minRightWidth,
    maxRightWidth,
    defaultRightWidth,
    storageKey,
    className = '',
}: ResizablePanelsProps) {
    // Use a ref to store the current width to avoid stale closures in event handlers
    const rightWidthRef = useRef<number>(defaultRightWidth);
    // State for UI updates
    const [rightWidth, setRightWidth] = useState<number | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isHovering, setIsHovering] = useState(false);

    // Refs for DOM elements
    const containerRef = useRef<HTMLDivElement>(null);
    const rightPanelRef = useRef<HTMLDivElement>(null);
    const dragHandleRef = useRef<HTMLDivElement>(null);

    // Track mouse position during drag
    const dragStartXRef = useRef<number | null>(null);
    const initialWidthRef = useRef<number>(defaultRightWidth);

    // Load width from localStorage on mount
    useEffect(() => {
        if (typeof window === 'undefined') return;

        try {
            const savedWidth = localStorage.getItem(storageKey);
            if (savedWidth) {
                const parsedWidth = parseInt(savedWidth, 10);
                if (!isNaN(parsedWidth) && parsedWidth >= minRightWidth && parsedWidth <= maxRightWidth) {
                    rightWidthRef.current = parsedWidth;
                    setRightWidth(parsedWidth);
                } else {
                    rightWidthRef.current = defaultRightWidth;
                    setRightWidth(defaultRightWidth);
                }
            } else {
                rightWidthRef.current = defaultRightWidth;
                setRightWidth(defaultRightWidth);
            }
        } catch (e) {
            console.error("Error loading from localStorage:", e);
            rightWidthRef.current = defaultRightWidth;
            setRightWidth(defaultRightWidth);
        }
    }, [storageKey, minRightWidth, maxRightWidth, defaultRightWidth]);

    // Save to localStorage - debounced and reliable
    const saveToLocalStorage = useCallback((width: number) => {
        if (typeof window === 'undefined') return;

        try {
            const validWidth = Math.max(minRightWidth, Math.min(maxRightWidth, width));
            localStorage.setItem(storageKey, validWidth.toString());
        } catch (e) {
            console.error("Error saving to localStorage:", e);
        }
    }, [storageKey, minRightWidth, maxRightWidth]);

    // Handle mouse down - start dragging
    const handleDragStart = useCallback((clientX: number) => {
        initialWidthRef.current = rightWidthRef.current;
        dragStartXRef.current = clientX;
        setIsDragging(true);

        // Disable text selection during drag
        document.body.style.userSelect = 'none';
        document.body.style.pointerEvents = 'none';
    }, []);

    // Handle mouse move - calculate new width
    const handleDrag = useCallback((clientX: number) => {
        if (!isDragging || dragStartXRef.current === null) return;

        // Calculate delta from start position
        const deltaX = dragStartXRef.current - clientX;

        // Calculate new width based on initial width + movement
        const newWidth = Math.max(
            minRightWidth,
            Math.min(maxRightWidth, initialWidthRef.current + deltaX)
        );

        // Update both ref (for event handlers) and state (for rendering)
        rightWidthRef.current = newWidth;
        setRightWidth(newWidth);
    }, [isDragging, minRightWidth, maxRightWidth]);

    // Handle drag end - save final position
    const handleDragEnd = useCallback(() => {
        if (!isDragging) return;

        // Reset drag state
        dragStartXRef.current = null;
        setIsDragging(false);

        // Re-enable text selection
        document.body.style.userSelect = '';
        document.body.style.pointerEvents = '';

        // Save final position to localStorage
        saveToLocalStorage(rightWidthRef.current);

        // Double-check save with a slight delay
        setTimeout(() => {
            saveToLocalStorage(rightWidthRef.current);
        }, 100);
    }, [isDragging, saveToLocalStorage]);

    // Set up global event listeners for drag
    useEffect(() => {
        if (!isDragging) return;

        const handleMouseMove = (e: MouseEvent) => {
            e.preventDefault();
            handleDrag(e.clientX);
        };

        const handleTouchMove = (e: TouchEvent) => {
            if (e.touches.length !== 1) return;
            e.preventDefault();
            handleDrag(e.touches[0].clientX);
        };

        // Add event listeners
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleDragEnd);
        window.addEventListener('touchmove', handleTouchMove, { passive: false });
        window.addEventListener('touchend', handleDragEnd);

        return () => {
            // Clean up event listeners
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleDragEnd);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleDragEnd);
        };
    }, [isDragging, handleDrag, handleDragEnd]);

    // Track hover state for handle visibility
    const handleMouseEnter = () => setIsHovering(true);
    const handleMouseLeave = () => setIsHovering(false);

    return (
        <div
            ref={containerRef}
            className={`flex w-full ${className}`}
        >
            {/* Left panel - flexible width */}
            <div
                className="flex-1 overflow-hidden my-auto"
                style={{
                    transition: isDragging ? 'none' : 'flex-grow 0.2s ease-out'
                }}
            >
                {leftPanel}
            </div>

            {/* Right panel with drag handle */}
            <div
                ref={rightPanelRef}
                style={{
                    width: rightWidth !== null ? `${rightWidth}px` : `${defaultRightWidth}px`,
                    transition: isDragging ? 'none' : 'width 0.2s ease-out',
                    position: 'relative'
                }}
            >
                {/* Drag handle - completely invisible until hover */}
                <div
                    ref={dragHandleRef}
                    className="absolute left-0 h-full flex items-center justify-center top-0 bottom-0 w-5 z-10 border-l border-gray-400 rounded-l-2xl dark:border-gray-500 cursor-col-resize"
                    style={{
                        opacity: isHovering || isDragging ? 1 : 0.5,
                        transition: 'opacity 0.2s ease-out'
                    }}
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                    onMouseDown={(e) => {
                        e.preventDefault();
                        handleDragStart(e.clientX);
                    }}
                    onTouchStart={(e) => {
                        if (e.touches.length !== 1) return;
                        e.preventDefault();
                        handleDragStart(e.touches[0].clientX);
                    }}
                >
                    {/* Thin vertical line - only visible on hover */}
                    <div
                        className="absolute left-0 top-0 flex items-center justify-center translate-x-full bottom-0 bg-gray-400 dark:bg-gray-500 transition-opacity duration-200"
                        style={{
                            opacity: isHovering || isDragging ? 0.5 : 0,
                        }}
                    />

                    {/* Handle dots - only visible on hover */}
                    <div
                        className="flex items-center justify-center"
                        style={{
                            opacity: isHovering || isDragging ? 1 : 0,
                            transition: 'opacity 0.2s ease-out'
                        }}
                    >
                        <div className="h-12 flex flex-col translate-x-[50%] items-center justify-center gap-1.5">
                            <div className="w-1 h-1 rounded-full bg-gray-400 dark:bg-gray-500" />
                            <div className="w-1 h-1 rounded-full bg-gray-400 dark:bg-gray-500" />
                            <div className="w-1 h-1 rounded-full bg-gray-400 dark:bg-gray-500" />
                        </div>
                    </div>

                    {/* Hover effect - subtle highlight */}
                    <div
                        className="absolute left-0 w-5 top-0 bottom-0 bg-gray-200 dark:bg-gray-700 transition-opacity duration-200"
                        style={{
                            opacity: isHovering && !isDragging ? 0.1 : 0
                        }}
                    />
                </div>

                {/* Right panel content */}
                <div className="h-full">
                    {rightPanel}
                </div>
            </div>
        </div>
    );
}