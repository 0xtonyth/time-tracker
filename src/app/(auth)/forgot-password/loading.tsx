"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function ForgotLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-md border bg-white p-6 shadow-sm">
        <Skeleton className="mb-4 h-7 w-44" />
        <div className="space-y-4">
          <div>
            <Skeleton className="mb-2 h-4 w-16" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}
