"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  const { data: authData, isLoading } = useQuery({
    queryKey: ["auth"],
    queryFn: async () => {
      const response = await api.get("/auth/me");
      return response.data;
    },
    retry: false,
  });

  useEffect(() => {
    if (!isLoading && authData?.user) {
      // All authenticated users go to dashboard
      router.push("/dashboard");
    }
  }, [authData, isLoading, router]);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <div className="text-center">
          <div className="text-gray-500">Loading...</div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="space-y-4 text-center">
        <h1 className="text-3xl font-semibold">Time Tracker App</h1>
        <p className="text-muted-foreground">
          Welcome! Please login or register to continue.
        </p>
        <div className="flex justify-center gap-3">
          <a href="/login" className="rounded bg-black px-4 py-2 text-white">
            Login
          </a>
          <a href="/register" className="rounded border px-4 py-2">
            Register
          </a>
        </div>
      </div>
    </main>
  );
}
