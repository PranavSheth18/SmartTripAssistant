"use client";
import { useState } from "react";
import GenerateTripForm from "../components/GenerateTripForm";
import Image from "next/image";
import { TripPageSkeleton } from "@/components/SkeletonLoader";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  return (
    <>
      {isLoading ? <TripPageSkeleton /> : (
        <div className="flex min-h-full items-center justify-center font-sans">
          <main className="flex min-h-full w-full justify-center items-center">
            <div className="w-3/5 py-16 ps-16 mx-auto">
              <div className={`flex flex-col`}>
                <div className="flex items-center justify-between mb-5">
                  <Image src="/logo.png" alt="Logo" width={220} height={75} className="dark:filter dark:invert" />
                  <p className="text-lg font-semibold text-black dark:text-white text-right">Tired of planning your next trip manually?<br />Let us help you!</p>
                </div>
                <GenerateTripForm tripId={0} locations={[]} onLoading={() => { setIsLoading(true); }} />
              </div>
            </div>
          </main>
        </div>
      )}
    </>
  );
}