"use client";

import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ContentCard from "@/components/ContentCard";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { Clock, ListChecks, BarChart3, Timer as TimerIcon } from "lucide-react";

interface DashboardData {
  period: {
    start: string;
    end: string;
  };
  summary: {
    totalMinutes: number;
    totalHours: number;
    totalEntries: number;
    averagePerDay: number;
  };
  breakdowns: {
    daily: Record<string, number>;
    projects: Record<string, number>;
    tasks: Record<string, number>;
  };
  activeTimer: {
    id: string;
    taskId: string;
    projectId: string;
    startTime: string;
    duration: number;
  } | null;
  targetUser?: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
}

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
}

export default function DashboardPage() {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0], // Last 30 days
    endDate: new Date().toISOString().split("T")[0], // Today
  });

  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  // Fetch current user to check role
  const { data: currentUserData } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const response = await api.get("/auth/me");
      return response.data;
    },
  });

  // Fetch dashboard data
  const {
    data: dashboardData,
    isLoading,
    error,
  } = useQuery<DashboardData>({
    queryKey: [
      "dashboard",
      dateRange.startDate,
      dateRange.endDate,
      selectedUserId,
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
      });
      if (selectedUserId) {
        params.append("userId", selectedUserId);
      }
      const response = await api.get(`/reports/dashboard?${params}`);
      return response.data;
    },
  });

  // Search users function
  const searchUsers = async (query: string, page: number = 1) => {
    if (!query.trim()) return;

    setIsSearching(true);
    try {
      const response = await api.get(
        `/users/search?q=${encodeURIComponent(query)}&page=${page}&limit=10`
      );
      setSearchResults(response.data.users || []);
      setTotalPages(response.data.totalPages || 1);
      setTotalUsers(response.data.totalUsers || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error("Failed to search users:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      searchUsers(searchQuery, 1);
      setIsSearchModalOpen(true);
    }
  };

  const handleUserSelect = (user: User) => {
    setSelectedUserId(user._id);
    setIsSearchModalOpen(false);
    setSearchQuery(user.name);
  };

  const handleClearUser = () => {
    setSelectedUserId("");
    setSearchQuery("");
  };

  const handleExport = async () => {
    try {
      const response = await api.post(
        "/reports/export",
        {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          userId: selectedUserId || undefined,
        },
        {
          responseType: "blob",
        }
      );

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;

      let filename = `time-tracking-export-${dateRange.startDate}-to-${dateRange.endDate}`;
      if (selectedUserId && dashboardData?.targetUser) {
        filename += `-${dashboardData.targetUser.name.replace(/\s+/g, "-")}`;
      }
      filename += ".csv";

      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      alert("Failed to export data");
    }
  };

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) {
      return `${mins} minutes`;
    } else if (mins === 0) {
      return `${hours} hour${hours !== 1 ? "s" : ""}`;
    } else {
      return `${hours} hour${hours !== 1 ? "s" : ""} ${mins} minute${mins !== 1 ? "s" : ""}`;
    }
  };

  const formatHours = (hours: number) => {
    if (hours === 0) return "0 hours";

    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);

    if (minutes === 0) {
      return `${wholeHours} hour${wholeHours !== 1 ? "s" : ""}`;
    } else {
      return `${wholeHours} hour${wholeHours !== 1 ? "s" : ""} ${minutes} minute${minutes !== 1 ? "s" : ""}`;
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl p-8">
        <div className="animate-pulse">
          <div className="mb-6 h-8 w-1/4 rounded bg-gray-200"></div>
          <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="rounded-lg bg-white p-6 shadow">
                <div className="mb-2 h-4 w-1/2 rounded bg-gray-200"></div>
                <div className="h-8 w-3/4 rounded bg-gray-200"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl p-8">
        <div className="rounded-lg border border-red-200 bg-red-50 p-6">
          <h2 className="mb-2 text-lg font-semibold text-red-800">
            Error Loading Dashboard
          </h2>
          <p className="text-red-700">
            Failed to load dashboard data. Please try again.
          </p>
          <pre className="mt-2 text-sm text-red-600">
            {JSON.stringify(error, null, 2)}
          </pre>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="mx-auto max-w-7xl p-8">
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-6">
          <h2 className="mb-2 text-lg font-semibold text-yellow-800">
            No Dashboard Data
          </h2>
          <p className="text-red-700">
            No dashboard data available for the selected date range and user.
            Please check if you have time entries or try adjusting the date
            range.
          </p>
        </div>
      </div>
    );
  }

  const dashboard = dashboardData;

  const dailyEntries = Object.entries(dashboard.breakdowns.daily)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 7);
  const maxDaily = dailyEntries.length
    ? Math.max(...dailyEntries.map(([, m]) => Number(m)))
    : 0;

  const projectEntries = Object.entries(dashboard.breakdowns.projects)
    .sort(([, a], [, b]) => Number(b) - Number(a))
    .slice(0, 5);
  const maxProject = projectEntries.length
    ? Math.max(...projectEntries.map(([, m]) => Number(m)))
    : 0;

  const taskEntries = Object.entries(dashboard.breakdowns.tasks)
    .sort(([, a], [, b]) => Number(b) - Number(a))
    .slice(0, 10);
  const maxTask = taskEntries.length
    ? Math.max(...taskEntries.map(([, m]) => Number(m)))
    : 0;

  return (
    <div className="mx-auto max-w-7xl p-8">
      <PageHeader
        title="Dashboard"
        subtitle={
          dashboard.targetUser ? (
            <span>
              Viewing data for:{" "}
              <span className="font-medium">{dashboard.targetUser.name}</span> (
              {dashboard.targetUser.role})
            </span>
          ) : undefined
        }
        action={<Button onClick={handleExport}>Export CSV</Button>}
      />

      {/* Date Range Filter */}
      <div className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 text-sm text-gray-600">
          <BarChart3 className="h-4 w-4" />
          💡 Tip: Default date range is set to last 30 days for more meaningful
          averages. Adjust the dates to see data from different periods.
        </div>
        <div className="flex items-center gap-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Start Date
            </label>
            <Input
              type="date"
              value={dateRange.startDate}
              onChange={(e) =>
                setDateRange((prev) => ({ ...prev, startDate: e.target.value }))
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              End Date
            </label>
            <Input
              type="date"
              value={dateRange.endDate}
              onChange={(e) =>
                setDateRange((prev) => ({ ...prev, endDate: e.target.value }))
              }
            />
          </div>

          {/* User Filter - Only for Admin/Manager */}
          {(currentUserData?.user?.role === "admin" ||
            currentUserData?.user?.role === "manager") && (
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                View User
              </label>
              <div className="flex gap-2">
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Search users by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                    className="w-64"
                  />
                  <Button
                    onClick={handleSearch}
                    disabled={!searchQuery.trim() || isSearching}
                  >
                    {isSearching ? "Searching..." : "Search"}
                  </Button>
                </div>
                {selectedUserId && (
                  <Button variant="outline" onClick={handleClearUser}>
                    Clear
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* User Search Modal */}
      <Dialog open={isSearchModalOpen} onOpenChange={setIsSearchModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select User</DialogTitle>
          </DialogHeader>

          <div className="mb-4">
            <div className="flex gap-2">
              <Input
                type="text"
                placeholder="Search users by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              />
              <Button
                onClick={handleSearch}
                disabled={!searchQuery.trim() || isSearching}
              >
                {isSearching ? "Searching..." : "Search"}
              </Button>
            </div>
          </div>

          {searchResults.length > 0 && (
            <>
              <div className="mb-4 text-sm text-gray-600">
                Found {totalUsers} users • Page {currentPage} of {totalPages}
              </div>

              <div className="max-h-96 overflow-y-auto">
                <div className="space-y-2">
                  {searchResults.map((user) => (
                    <div
                      key={user._id}
                      onClick={() => handleUserSelect(user)}
                      className="cursor-pointer rounded-lg border border-gray-200 p-3 transition-colors hover:border-blue-300 hover:bg-gray-50"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">
                            {user.name}
                          </div>
                          <div className="text-sm text-gray-600">
                            {user.email}
                          </div>
                        </div>
                        <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                          {user.role}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between">
                  <Button
                    variant="outline"
                    onClick={() => searchUsers(searchQuery, currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => searchUsers(searchQuery, currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}

          {searchResults.length === 0 && !isSearching && searchQuery && (
            <div className="py-8 text-center text-gray-500">
              No users found matching &quot;{searchQuery}&quot;
            </div>
          )}

          {!searchQuery && (
            <div className="py-8 text-center text-gray-500">
              Enter a name or email to search for users
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Active Timer Alert */}
      {dashboard.activeTimer && (
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-blue-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-blue-800">
                You have an active timer running
              </p>
              <p className="mt-1 text-sm text-blue-700">
                Go to{" "}
                <a href="/time-tracking" className="underline">
                  Time Tracking
                </a>{" "}
                to manage it
              </p>
            </div>
          </div>
        </div>
      )}

      {/* No Data Message */}
      {dashboard.summary.totalEntries === 0 && (
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <svg
                className="h-5 w-5 text-blue-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-blue-800">
                No time entries found
              </p>
              <p className="text-sm text-blue-700">
                {selectedUserId
                  ? "The selected user has no time entries in the specified date range."
                  : "No time entries found in the specified date range. Try adjusting the dates or check if users have logged time."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <ContentCard>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Clock className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Hours</p>
              <p className="text-2xl font-semibold text-gray-900">
                {formatHours(dashboard.summary.totalHours)}
              </p>
            </div>
          </div>
        </ContentCard>

        <ContentCard>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <ListChecks className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Time Entries</p>
              <p className="text-2xl font-semibold text-gray-900">
                {dashboard.summary.totalEntries}
              </p>
            </div>
          </div>
        </ContentCard>

        <ContentCard>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <BarChart3 className="h-8 w-8 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Daily Average</p>
              <p className="text-2xl font-semibold text-gray-900">
                {dashboard.summary.averagePerDay > 0
                  ? formatTime(dashboard.summary.averagePerDay)
                  : "0 minutes"}
              </p>
              {dashboard.summary.averagePerDay < 1 &&
                dashboard.summary.averagePerDay > 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    (Very small average - consider narrowing date range)
                  </p>
                )}
            </div>
          </div>
        </ContentCard>

        <ContentCard>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TimerIcon className="h-8 w-8 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Timer</p>
              <p className="text-2xl font-semibold text-gray-900">
                {dashboard.activeTimer ? "Running" : "None"}
              </p>
            </div>
          </div>
        </ContentCard>
      </div>

      {/* Charts Section */}
      <div className="mb-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Daily Breakdown */}
        <ContentCard title="Daily Time Breakdown">
          {dailyEntries.length === 0 ? (
            <div className="py-6 text-center text-gray-500">No data</div>
          ) : (
            <div className="space-y-3">
              {dailyEntries.map(([date, minutes]) => (
                <div key={date} className="flex items-center gap-3">
                  <span className="text-muted-foreground w-32 shrink-0 text-sm">
                    {new Date(date).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <Progress
                    value={maxDaily ? (Number(minutes) / maxDaily) * 100 : 0}
                    colorClassName="bg-blue-600"
                  />
                  <span className="w-24 shrink-0 text-right text-sm font-medium">
                    {formatTime(Number(minutes))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </ContentCard>

        {/* Project Breakdown */}
        <ContentCard title="Project Time Breakdown">
          {projectEntries.length === 0 ? (
            <div className="py-6 text-center text-gray-500">No data</div>
          ) : (
            <div className="space-y-3">
              {projectEntries.map(([project, minutes]) => (
                <div key={project} className="flex items-center gap-3">
                  <span className="text-muted-foreground w-48 shrink-0 truncate text-sm">
                    {project}
                  </span>
                  <Progress
                    value={
                      maxProject ? (Number(minutes) / maxProject) * 100 : 0
                    }
                    colorClassName="bg-green-600"
                  />
                  <span className="w-24 shrink-0 text-right text-sm font-medium">
                    {formatTime(Number(minutes))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </ContentCard>
      </div>

      {/* Task Breakdown */}
      <ContentCard title="Top Tasks by Time">
        {taskEntries.length === 0 ? (
          <div className="py-6 text-center text-gray-500">No data</div>
        ) : (
          <div className="space-y-3">
            {taskEntries.map(([task, minutes]) => (
              <div key={task} className="flex items-center gap-3">
                <span className="w-64 shrink-0 truncate text-sm">{task}</span>
                <Progress
                  value={maxTask ? (Number(minutes) / maxTask) * 100 : 0}
                  colorClassName="bg-purple-600"
                />
                <span className="w-24 shrink-0 text-right text-sm font-medium">
                  {formatTime(Number(minutes))}
                </span>
              </div>
            ))}
          </div>
        )}
      </ContentCard>
    </div>
  );
}
