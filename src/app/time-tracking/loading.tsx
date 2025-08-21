"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function TimeTrackingLoading() {
  return (
    <main className="mx-auto max-w-7xl p-8">
      <div className="mb-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-2 h-4 w-72" />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <div className="rounded-lg border bg-white p-6">
            <Skeleton className="mb-4 h-5 w-40" />
            <div className="space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </div>

          <div className="rounded-lg border bg-white p-6">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="mt-2 h-10 w-full" />
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-lg border bg-white p-6">
            <Skeleton className="mb-4 h-5 w-40" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
            <Skeleton className="mt-4 h-10 w-32" />
          </div>
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
