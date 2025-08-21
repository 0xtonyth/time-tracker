"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { ITask } from "@/models/Task";
import { IProject } from "@/models/Project";
import { ManualTimeEntryInput } from "@/lib/validators";

interface TimeEntryFormProps {
  tasks: ITask[];
  projects: IProject[];
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function TimeEntryForm({
  tasks,
  projects,
  onSuccess,
  onCancel,
}: TimeEntryFormProps) {
  const [formData, setFormData] = useState<ManualTimeEntryInput>({
    taskId: "",
    projectId: "",
    startTime: "",
    endTime: "",
    duration: 0,
    description: "",
  });

  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data: ManualTimeEntryInput) => api.post("/time-entries", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      if (error.response?.data?.error) {
        alert(error.response.data.error);
      } else {
        alert("Failed to create time entry");
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.taskId ||
      !formData.projectId ||
      !formData.startTime ||
      !formData.endTime
    ) {
      alert("Please fill in all required fields");
      return;
    }

    if (!formData.duration) {
      const start = new Date(formData.startTime);
      const end = new Date(formData.endTime);
      const durationMinutes = Math.round(
        (end.getTime() - start.getTime()) / (1000 * 60)
      );
      formData.duration = durationMinutes;
    }

    createMutation.mutate(formData);
  };

  const handleInputChange = (
    field: keyof ManualTimeEntryInput,
    value: string | number
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const getProjectById = (projectId: string) => {
    return projects.find((p) => (p._id || p.id) === projectId);
  };

  const getTaskById = (taskId: string) => {
    return tasks.find((t) => (t._id || t.id) === taskId);
  };

  const filteredTasks = formData.projectId
    ? tasks.filter((task) => task.projectId === formData.projectId)
    : tasks;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label className="mb-1">Project *</Label>
        <Select
          value={formData.projectId}
          onValueChange={(v) => {
            handleInputChange("projectId", v);
            handleInputChange("taskId", "");
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select a project" />
          </SelectTrigger>
          <SelectContent>
            {projects.map((project) => (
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
        <Label className="mb-1">Task *</Label>
        <Select
          value={formData.taskId}
          onValueChange={(v) => handleInputChange("taskId", v)}
        >
          <SelectTrigger disabled={!formData.projectId}>
            <SelectValue
              placeholder={
                formData.projectId ? "Select a task" : "Select a project first"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {filteredTasks.map((task) => (
              <SelectItem
                key={task._id || task.id}
                value={(task._id || task.id) as string}
              >
                {task.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <Label className="mb-1">Start Time *</Label>
          <Input
            type="datetime-local"
            value={formData.startTime}
            onChange={(e) => handleInputChange("startTime", e.target.value)}
            required
          />
        </div>

        <div>
          <Label className="mb-1">End Time *</Label>
          <Input
            type="datetime-local"
            value={formData.endTime}
            onChange={(e) => handleInputChange("endTime", e.target.value)}
            required
          />
        </div>
      </div>

      <div>
        <Label className="mb-1">Description</Label>
        <textarea
          value={formData.description}
          onChange={(e) => handleInputChange("description", e.target.value)}
          placeholder="What did you work on?"
          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          rows={3}
        />
      </div>

      <div className="flex justify-end space-x-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={createMutation.isPending}>
          {createMutation.isPending ? "Creating..." : "Create Time Entry"}
        </Button>
      </div>
    </form>
  );
}
