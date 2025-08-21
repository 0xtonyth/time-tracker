"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { IProject } from "@/models/Project";
import { CreateProjectInput } from "@/lib/validators";
import ProjectCard from "@/components/ProjectCard";
import ProjectForm from "@/components/ProjectForm";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { ListChecks } from "lucide-react";
import ContentCard from "@/components/ContentCard";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectsPage() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingProject, setEditingProject] = useState<IProject | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const queryClient = useQueryClient();

  // Fetch current user to check permissions
  const { data: userData } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const response = await api.get("/auth/me");
      return response.data;
    },
  });

  // Fetch projects
  const { data: projectsData, isLoading } = useQuery({
    queryKey: ["projects", statusFilter],
    queryFn: async () => {
      const params = statusFilter ? `?status=${statusFilter}` : "";
      const response = await api.get(`/projects${params}`);
      return response.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (data: CreateProjectInput) => api.post("/projects", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setShowCreateForm(false);
    },
    onError: (error: any) => {
      if (error.response?.data?.error) {
        alert(error.response.data.error);
      } else {
        alert("Failed to create project");
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateProjectInput }) =>
      api.put(`/projects/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setEditingProject(null);
    },
    onError: (error: any) => {
      if (error.response?.data?.error) {
        alert(error.response.data.error);
      } else {
        alert("Failed to update project");
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/projects/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (error: any) => {
      if (error.response?.data?.error) {
        alert(error.response.data.error);
      } else {
        alert("Failed to delete project");
      }
    },
  });

  const handleCreateProject = (data: CreateProjectInput) => {
    createMutation.mutate(data);
  };

  const handleUpdateProject = (data: CreateProjectInput) => {
    if (editingProject) {
      updateMutation.mutate({
        id: editingProject._id || editingProject.id,
        data,
      });
    }
  };

  const handleDeleteProject = (id: string) => {
    deleteMutation.mutate(id);
  };

  const projects = projectsData?.projects || [];
  const userRole = userData?.user?.role;
  const canManageProjects = userRole === "admin" || userRole === "manager";

  // Check if user has permission to access this page
  if (userData && !canManageProjects) {
    return (
      <div className="mx-auto max-w-7xl p-8">
        <div className="text-center">
          <h1 className="mb-4 text-3xl font-semibold text-gray-900">
            Access Denied
          </h1>
          <p className="mb-6 text-gray-600">
            You don&apos;t have permission to manage projects. Only
            administrators and managers can access this page.
          </p>
          <a
            href="/dashboard"
            className="inline-flex items-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Go to Dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl p-8">
      <PageHeader
        title="Projects"
        action={
          canManageProjects ? (
            <Button onClick={() => setShowCreateForm(true)}>
              Create Project
            </Button>
          ) : undefined
        }
      />

      {/* Filters */}
      <ContentCard title="Filters" className="mb-6">
        <Select
          value={statusFilter || "__all__"}
          onValueChange={(v) => setStatusFilter(v === "__all__" ? "" : v)}
        >
          <SelectTrigger className="w-56">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="on-hold">On Hold</SelectItem>
          </SelectContent>
        </Select>
      </ContentCard>

      {/* Create/Edit Form Modal */}
      <Dialog
        open={showCreateForm || !!editingProject}
        onOpenChange={(open) => {
          if (!open) {
            setShowCreateForm(false);
            setEditingProject(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingProject ? "Edit Project" : "Create New Project"}
            </DialogTitle>
          </DialogHeader>
          <ProjectForm
            project={editingProject || undefined}
            onSubmit={
              editingProject ? handleUpdateProject : handleCreateProject
            }
            onCancel={() => {
              setShowCreateForm(false);
              setEditingProject(null);
            }}
            isLoading={createMutation.isPending || updateMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      {/* Projects Grid */}
      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="py-8 text-center">
          <div className="text-gray-500">No projects found.</div>
          {!showCreateForm && canManageProjects && (
            <Button onClick={() => setShowCreateForm(true)}>
              Create Your First Project
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project: IProject) => (
            <ProjectCard
              key={project._id || project.id}
              project={project}
              onEdit={canManageProjects ? setEditingProject : undefined}
              onDelete={canManageProjects ? handleDeleteProject : undefined}
              canEdit={canManageProjects}
            />
          ))}
        </div>
      )}
    </div>
  );
}
