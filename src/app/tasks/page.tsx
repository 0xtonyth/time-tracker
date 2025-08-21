"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { ITask } from "@/models/Task";
import { IProject } from "@/models/Project";
import { CreateTaskInput } from "@/lib/validators";
import TaskCard from "@/components/TaskCard";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import TaskForm from "@/components/TaskForm";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Folder, ListChecks, Flag, User as UserIcon } from "lucide-react";
import ContentCard from "@/components/ContentCard";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

export default function TasksPage() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTask, setEditingTask] = useState<ITask | null>(null);
  const [filters, setFilters] = useState({
    projectId: "",
    status: "",
    priority: "",
    assignedTo: "",
  });
  const queryClient = useQueryClient();

  // Fetch tasks with filters
  const { data: tasksData, isLoading: tasksLoading } = useQuery({
    queryKey: ["tasks", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      const response = await api.get(`/tasks?${params.toString()}`);
      return response.data;
    },
  });

  // Fetch projects for the form and filters
  const { data: projectsData, isLoading: projectsLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const response = await api.get("/projects");
      return response.data;
    },
  });

  // Fetch current user data
  const { data: userData } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const response = await api.get("/auth/me");
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateTaskInput) => api.post("/tasks", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setShowCreateForm(false);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateTaskInput }) =>
      api.put(`/tasks/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setEditingTask(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tasks/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.put(`/tasks/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  const handleCreateTask = (data: CreateTaskInput) => {
    createMutation.mutate(data);
  };

  const handleUpdateTask = (data: CreateTaskInput) => {
    if (editingTask) {
      updateMutation.mutate({ id: editingTask._id || editingTask.id, data });
    }
  };

  const handleDeleteTask = (taskId: string) => {
    deleteMutation.mutate(taskId);
  };

  const handleStatusChange = (taskId: string, status: string) => {
    statusMutation.mutate({ id: taskId, status });
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const tasks = tasksData?.tasks || [];
  const projects = projectsData?.projects || [];

  const getProjectById = (projectId: string) => {
    return projects.find((p: IProject) => (p._id || p.id) === projectId);
  };

  return (
    <main className="mx-auto max-w-7xl p-8">
      <PageHeader
        title="Task Management"
        action={
          <Button onClick={() => setShowCreateForm(true)}>Create Task</Button>
        }
      />

      {/* Filters */}
      <ContentCard title="Filters" className="mb-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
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
                <ListChecks className="h-4 w-4" /> Status
              </span>
            </label>
            <Select
              value={filters.status || "__all__"}
              onValueChange={(v) =>
                handleFilterChange("status", v === "__all__" ? "" : v)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Statuses</SelectItem>
                <SelectItem value="not-started">Not Started</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              <span className="inline-flex items-center gap-1">
                <Flag className="h-4 w-4" /> Priority
              </span>
            </label>
            <Select
              value={filters.priority || "__all__"}
              onValueChange={(v) =>
                handleFilterChange("priority", v === "__all__" ? "" : v)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="All Priorities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Priorities</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              <span className="inline-flex items-center gap-1">
                <UserIcon className="h-4 w-4" /> Assigned To
              </span>
            </label>
            <Input
              type="text"
              value={filters.assignedTo}
              onChange={(e) => handleFilterChange("assignedTo", e.target.value)}
              placeholder="Search assignee"
            />
          </div>
        </div>
      </ContentCard>

      {/* Create/Edit Form Modal */}
      <Dialog
        open={showCreateForm || !!editingTask}
        onOpenChange={(open) => {
          if (!open) {
            setShowCreateForm(false);
            setEditingTask(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingTask ? "Edit Task" : "Create New Task"}
            </DialogTitle>
          </DialogHeader>
          <TaskForm
            task={editingTask || undefined}
            projects={projects}
            onSubmit={editingTask ? handleUpdateTask : handleCreateTask}
            onCancel={() => {
              setShowCreateForm(false);
              setEditingTask(null);
            }}
            isLoading={createMutation.isPending || updateMutation.isPending}
            userRole={userData?.user?.role}
          />
        </DialogContent>
      </Dialog>

      {/* Tasks Grid */}
      {tasksLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="py-8 text-center">
          <div className="text-gray-500">No tasks found.</div>
          {!showCreateForm && (
            <Button variant="link" onClick={() => setShowCreateForm(true)}>
              Create your first task
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tasks.map((task: ITask) => (
            <TaskCard
              key={task._id || task.id}
              task={task}
              project={getProjectById(task.projectId)}
              onEdit={setEditingTask}
              onDelete={handleDeleteTask}
              onStatusChange={handleStatusChange}
              canEdit={true}
              userRole={userData?.user?.role}
              currentUserId={userData?.user?.id}
            />
          ))}
        </div>
      )}

      {/* Error handling */}
      {(createMutation.error ||
        updateMutation.error ||
        deleteMutation.error ||
        statusMutation.error) && (
        <div className="fixed bottom-4 right-4 rounded-md bg-red-600 px-4 py-2 text-white">
          An error occurred. Please try again.
        </div>
      )}
    </main>
  );
}
