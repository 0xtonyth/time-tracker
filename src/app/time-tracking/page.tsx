"use client";

import { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/axios";
import { ITask } from "@/models/Task";
import { IProject } from "@/models/Project";
import { ITimeEntry } from "@/models/TimeEntry";
import Timer from "@/components/Timer";
import TimeEntryForm from "@/components/TimeEntryForm";
import TimeEntryCard from "@/components/TimeEntryCard";
import { Button } from "@/components/ui/button";
import { Folder, CalendarRange } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import ContentCard from "@/components/ContentCard";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

function TimeTrackingContent() {
  const queryClient = useQueryClient();
  const [showManualForm, setShowManualForm] = useState(false);
  const [selectedTask, setSelectedTask] = useState<ITask | null>(null);
  const [selectedProject, setSelectedProject] = useState<IProject | null>(null);
  const [filters, setFilters] = useState({
    projectId: "",
    dateRange: "Last 30 days",
  });

  // Get task from URL parameter
  const [urlTaskId, setUrlTaskId] = useState<string | null>(null);
  const searchParams = useSearchParams();

  // Handle URL parameters
  useEffect(() => {
    const taskParam = searchParams.get("task");
    if (taskParam) {
      setUrlTaskId(taskParam);
    }
  }, [searchParams]);

  // Calculate date range based on selection
  const formatLocalDate = useCallback((d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }, []);

  const getDateRange = useCallback(
    (range: string) => {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      let result;

      switch (range) {
        case "Today":
          result = {
            startDate: formatLocalDate(today),
            endDate: formatLocalDate(today),
          };
          break;
        case "This Week":
          const startOfWeek = new Date(today);
          startOfWeek.setDate(today.getDate() - today.getDay());
          const endOfWeek = new Date(startOfWeek);
          endOfWeek.setDate(startOfWeek.getDate() + 6);
          result = {
            startDate: formatLocalDate(startOfWeek),
            endDate: formatLocalDate(endOfWeek),
          };
          break;
        case "This Month":
          const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
          const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          result = {
            startDate: formatLocalDate(startOfMonth),
            endDate: formatLocalDate(endOfMonth),
          };
          break;
        case "Last Month":
          const startOfLastMonth = new Date(
            now.getFullYear(),
            now.getMonth() - 1,
            1
          );
          const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
          result = {
            startDate: formatLocalDate(startOfLastMonth),
            endDate: formatLocalDate(endOfLastMonth),
          };
          break;
        case "Last 30 days":
        default:
          const thirtyDaysAgo = new Date(today);
          thirtyDaysAgo.setDate(today.getDate() - 30);
          result = {
            startDate: formatLocalDate(thirtyDaysAgo),
            endDate: formatLocalDate(today),
          };
          break;
      }

      console.log(`Date range for "${range}":`, result);
      return result;
    },
    [formatLocalDate]
  );

  // Fetch current user
  const { data: userData, isLoading: userLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const response = await api.get("/auth/me");
      return response.data;
    },
  });

  // Fetch tasks
  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ["tasks"],
    queryFn: async () => {
      const response = await api.get("/tasks");
      return response.data;
    },
  });

  // Fetch projects
  const { data: projectsData, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const response = await api.get("/projects");
      return response.data;
    },
  });

  const { data: myTimeEntriesData, isLoading: myTimeEntriesLoading } = useQuery(
    {
      queryKey: ["time-entries", "me"],
      queryFn: async () => {
        if (!userData?.user?.id) return { timeEntries: [] };
        const params = new URLSearchParams();
        params.append("userId", userData.user.id);
        const response = await api.get(`/time-entries?${params.toString()}`);
        return response.data;
      },
      enabled: !!userData?.user?.id,
    }
  );

  // Fetch time entries with calculated date range
  const { data: timeEntriesData, isLoading: timeEntriesLoading } = useQuery({
    queryKey: ["time-entries", filters],
    queryFn: async () => {
      const dateRange = getDateRange(filters.dateRange);
      const params = new URLSearchParams();
      if (filters.projectId) params.append("projectId", filters.projectId);
      if (dateRange.startDate) params.append("startDate", dateRange.startDate);
      if (dateRange.endDate) params.append("endDate", dateRange.endDate);

      const queryString = params.toString();
      console.log("Time entries query:", {
        filters,
        dateRange,
        queryString,
        fullUrl: `/time-entries?${queryString}`,
      });

      const response = await api.get(`/time-entries?${queryString}`);

      return response.data;
    },
  });

  const tasks = useMemo(() => tasksData?.tasks || [], [tasksData?.tasks]);
  const selectableTasks = useMemo(
    () => tasks.filter((t: ITask) => t.status !== "completed"),
    [tasks]
  );
  const projects = useMemo(
    () => projectsData?.projects || [],
    [projectsData?.projects]
  );
  const timeEntries = useMemo(
    () => timeEntriesData?.timeEntries || [],
    [timeEntriesData?.timeEntries]
  );

  const myTimeEntries = useMemo(
    () => myTimeEntriesData?.timeEntries || [],
    [myTimeEntriesData?.timeEntries]
  );

  // Detect active timer
  const activeTimer = useMemo(() => {
    const uid = userData?.user?.id;
    if (!uid) return null;
    const source = myTimeEntries.length > 0 ? myTimeEntries : timeEntries;
    const entry = (source as ITimeEntry[]).find(
      (e: ITimeEntry) => e.isActive && e.userId === uid
    );
    return entry || null;
  }, [myTimeEntries, timeEntries, userData?.user?.id]);

  const getProjectById = useCallback(
    (projectId: string) => {
      return projects.find((p: IProject) => (p._id || p.id) === projectId);
    },
    [projects]
  );

  const getTaskById = useCallback(
    (taskId: string) => {
      return tasks.find((t: ITask) => (t._id || t.id) === taskId);
    },
    [tasks]
  );

  const handleTaskSelect = useCallback(
    (task: ITask) => {
      setSelectedTask(task);
      setSelectedProject(getProjectById(task.projectId) || null);
    },
    [getProjectById]
  );

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  // Auto-select task from URL parameter
  useEffect(() => {
    if (urlTaskId && tasks.length > 0) {
      const task = tasks.find((t: ITask) => (t._id || t.id) === urlTaskId);
      if (task) {
        handleTaskSelect(task);
      }
    }
  }, [urlTaskId, tasks, handleTaskSelect]);

  // Auto-select task from active timer if available
  useEffect(() => {
    if (activeTimer && !selectedTask) {
      const task = getTaskById(activeTimer.taskId);
      if (task) {
        handleTaskSelect(task);
      }
    }
  }, [activeTimer, selectedTask, getTaskById, handleTaskSelect]);

  const handleTimerStart = () => {
    // Timer started - add notifications logic
  };

  const handleTimerStop = () => {
    // Timer stopped - add notifications logic
  };

  const handleManualEntrySuccess = () => {
    setShowManualForm(false);
  };

  const handleExport = async () => {
    try {
      const dateRange = getDateRange(filters.dateRange);
      const response = await api.post(
        "/reports/export",
        {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
          projectId: filters.projectId,
        },
        {
          responseType: "blob",
        }
      );

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `time-tracking-export-${new Date().toISOString().split("T")[0]}.csv`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert("Failed to export data");
    }
  };

  const formatDuration = (duration: number) => {
    let minutes: number;
    if (duration < 1 && duration > 0) {
      minutes = duration * 60;
    } else {
      minutes = duration;
    }

    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);

    if (hours === 0) {
      return `${mins} minute${mins !== 1 ? "s" : ""}`;
    } else if (mins === 0) {
      return `${hours} hour${hours !== 1 ? "s" : ""}`;
    } else {
      return `${hours} hour${hours !== 1 ? "s" : ""} ${mins} minute${mins !== 1 ? "s" : ""}`;
    }
  };

  const totalTime = timeEntries.reduce((sum: number, te: ITimeEntry) => {
    let durationInMinutes: number;
    if (te.duration < 1 && te.duration > 0) {
      durationInMinutes = te.duration * 60;
    } else {
      durationInMinutes = te.duration;
    }
    return sum + durationInMinutes;
  }, 0);

  return (
    <main className="mx-auto max-w-7xl p-8">
      <PageHeader
        title="Time Tracking"
        subtitle="Track your time with timers or add manual entries"
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Column - Timer and Task Selection */}
        <div className="space-y-6 lg:col-span-1">
          {/* Task Selection */}
          <ContentCard title="Select Task">
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {tasksLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full" />
                  ))}
                </div>
              ) : selectableTasks.length === 0 ? (
                <div className="py-4 text-center text-gray-500">
                  No tasks available
                </div>
              ) : (
                selectableTasks.map((task: ITask) => {
                  const project = getProjectById(task.projectId);
                  const isActive =
                    (selectedTask?._id || selectedTask?.id) ===
                    (task._id || task.id);
                  return (
                    <button
                      key={task._id || task.id}
                      onClick={() => handleTaskSelect(task)}
                      className={`w-full rounded-md border p-3 text-left transition-colors ${
                        isActive
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium text-gray-900">
                            {task.title}
                          </div>
                          <div className="text-sm text-gray-600">
                            {project?.name}
                          </div>
                        </div>
                        <span className="text-xs capitalize text-gray-500">
                          {task.status}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </ContentCard>

          {/* Timer */}
          {selectedTask && selectedProject && (
            <Timer
              task={selectedTask}
              project={selectedProject}
              activeTimer={activeTimer}
              onTimerStart={handleTimerStart}
              onTimerStop={handleTimerStop}
              currentUserId={userData?.user?.id}
            />
          )}

          {/* Show active timer info if different task is selected */}
          {activeTimer &&
            selectedTask &&
            activeTimer.taskId !== (selectedTask._id || selectedTask.id) && (
              <div className="rounded-lg border bg-blue-50 p-4 shadow-sm">
                <h3 className="mb-2 text-lg font-medium text-blue-900">
                  Active Timer
                </h3>
                <p className="text-sm text-blue-700">
                  Currently tracking:{" "}
                  <strong>
                    {getTaskById(activeTimer.taskId)?.title || "Unknown Task"}
                  </strong>
                </p>
                <p className="mt-1 text-xs text-blue-600">
                  Switch to that task to control the timer, or stop it first.
                </p>
              </div>
            )}

          {/* Manual Entry Button */}
          <div className="text-center">
            <Button className="w-full" onClick={() => setShowManualForm(true)}>
              Add Manual Time Entry
            </Button>
          </div>
        </div>

        {/* Right Column - Time Entries and Manual Form */}
        <div className="space-y-6 lg:col-span-2">
          {/* Filters */}
          <ContentCard title="Time Entries">
            <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  <span className="inline-flex items-center gap-1">
                    <Folder className="h-4 w-4" /> Project
                  </span>
                </label>
                <Select
                  value={filters.projectId || "__all__"}
                  onValueChange={(v) =>
                    handleFilterChange("projectId", v === "__all__" ? "" : v)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Projects" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">All Projects</SelectItem>
                    {projects.map((project: IProject) => (
                      <SelectItem
                        key={project._id || project.id}
                        value={(project._id || project.id) as string}
                      >
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  <span className="inline-flex items-center gap-1">
                    <CalendarRange className="h-4 w-4" /> Date Range
                  </span>
                </label>
                <Select
                  value={filters.dateRange}
                  onValueChange={(v) => handleFilterChange("dateRange", v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Last 30 days">Last 30 days</SelectItem>
                    <SelectItem value="Today">Today</SelectItem>
                    <SelectItem value="This Week">This Week</SelectItem>
                    <SelectItem value="This Month">This Month</SelectItem>
                    <SelectItem value="Last Month">Last Month</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Summary */}
            <div className="flex items-center justify-between border-t py-3">
              <span className="text-sm text-gray-600">
                {timeEntries.length} entries
              </span>
              <div className="flex items-center space-x-3">
                <span className="text-lg font-semibold text-blue-600">
                  Total: {formatDuration(totalTime)}
                </span>
                <Button onClick={handleExport} variant="secondary">
                  Export CSV
                </Button>
              </div>
            </div>
          </ContentCard>

          {/* Manual Entry Form Modal */}
          <Dialog open={showManualForm} onOpenChange={setShowManualForm}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Manual Time Entry</DialogTitle>
              </DialogHeader>
              <TimeEntryForm
                tasks={tasks}
                projects={projects}
                onSuccess={handleManualEntrySuccess}
                onCancel={() => setShowManualForm(false)}
              />
            </DialogContent>
          </Dialog>

          {/* Time Entries List */}
          <div className="space-y-4">
            {timeEntriesLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-28 w-full" />
                ))}
              </div>
            ) : timeEntries.length === 0 ? (
              <div className="py-8 text-center text-gray-500">
                No time entries found for the selected filters.
              </div>
            ) : (
              timeEntries.map((timeEntry: ITimeEntry) => {
                const task = getTaskById(timeEntry.taskId);
                const project = getProjectById(timeEntry.projectId);

                if (!task || !project) return null;

                return (
                  <TimeEntryCard
                    key={timeEntry._id || timeEntry.id}
                    timeEntry={timeEntry}
                    task={task}
                    project={project}
                    canEdit={true}
                    onDelete={(id) => {
                      queryClient.invalidateQueries({
                        queryKey: ["time-entries"],
                      });
                      queryClient.invalidateQueries({ queryKey: ["reports"] });
                    }}
                  />
                );
              })
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default function TimeTrackingPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <TimeTrackingContent />
    </Suspense>
  );
}
