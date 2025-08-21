"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function Navigation() {
  const router = useRouter();
  const pathname = usePathname();

  const { data: authData } = useQuery({
    queryKey: ["auth"],
    queryFn: async () => {
      const response = await api.get("/auth/me");
      return response.data;
    },
    retry: false,
  });

  const logoutMutation = useMutation({
    mutationFn: () => api.post("/auth/logout"),
    onSuccess: () => {
      router.push("/login");
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const userRole = authData?.user?.role;
  const isAdmin = userRole === "admin";
  const isManager = userRole === "manager";
  const canManageProjects = isAdmin || isManager;

  const linkClass = (href: string) =>
    `rounded-md px-3 py-2 text-sm font-medium ${
      pathname === href ? "text-gray-900" : "text-gray-700 hover:text-gray-900"
    }`;

  return (
    <nav className="border-b bg-white shadow-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <a
              href="/dashboard"
              className="text-xl font-semibold text-gray-900"
            >
              Time Tracker
            </a>
          </div>

          <div className="flex items-center space-x-1">
            <a href="/dashboard" className={linkClass("/dashboard")}>
              Dashboard
            </a>
            {canManageProjects && (
              <a href="/projects" className={linkClass("/projects")}>
                Projects
              </a>
            )}
            <a href="/tasks" className={linkClass("/tasks")}>
              Tasks
            </a>
            <a href="/time-tracking" className={linkClass("/time-tracking")}>
              Time Tracking
            </a>

            {authData?.user && (
              <div className="ml-3 hidden text-sm text-gray-600 sm:block">
                {authData.user.name} ({authData.user.role})
              </div>
            )}

            <Button
              variant="ghost"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
            >
              {logoutMutation.isPending ? "Logging out..." : "Logout"}
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
}
