"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { createTaskSchema, CreateTaskInput } from "@/lib/validators";
import { ITask } from "@/models/Task";
import { IProject } from "@/models/Project";
import { api } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

interface TaskFormProps {
  task?: ITask;
  projects: IProject[];
  onSubmit: (data: CreateTaskInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
  userRole?: string;
}

export default function TaskForm({
  task,
  projects,
  onSubmit,
  onCancel,
  isLoading = false,
  userRole = "employee",
}: TaskFormProps) {
  const { data: usersData } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const response = await api.get("/users");
      return response.data;
    },
    enabled: userRole !== "employee",
  });

  const users = usersData?.users || [];

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<CreateTaskInput>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: task
      ? {
          title: task.title,
          description: task.description,
          projectId: (task.projectId as unknown as string) || "",
          assignedTo:
            (typeof task.assignedTo === "object"
              ? (task.assignedTo as any)?._id || (task.assignedTo as any)?.id
              : (task.assignedTo as unknown as string)) || "",
          priority: task.priority,
          estimatedHours: task.estimatedHours,
        }
      : {
          priority: "medium",
        },
  });

  const projectIdValue = watch("projectId") as unknown as string | undefined;
  const priorityValue = watch("priority") as unknown as string | undefined;
  const assignedToField = watch("assignedTo") as unknown as any;
  const assignedToValue =
    typeof assignedToField === "object"
      ? assignedToField?._id || assignedToField?.id
      : (assignedToField as string | undefined);

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <input
        type="hidden"
        value={projectIdValue || ""}
        {...register("projectId")}
      />
      <input
        type="hidden"
        value={assignedToValue || ""}
        {...register("assignedTo")}
      />
      <div>
        <Label className="mb-1">Task Title *</Label>
        <Input
          type="text"
          {...register("title")}
          placeholder="Enter task title"
        />
        {errors.title && (
          <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
        )}
      </div>

      <div>
        <Label className="mb-1">Description *</Label>
        <Textarea
          {...register("description")}
          rows={3}
          placeholder="Describe the task"
        />
        {errors.description && (
          <p className="mt-1 text-xs text-red-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="mb-1">Project *</Label>
          <Select
            value={projectIdValue || undefined}
            onValueChange={(v) =>
              setValue("projectId", v, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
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
          {errors.projectId && (
            <p className="mt-1 text-xs text-red-600">
              {errors.projectId.message}
            </p>
          )}
        </div>

        <div>
          <Label className="mb-1">Priority</Label>
          <Select
            value={priorityValue || undefined}
            onValueChange={(v) =>
              setValue("priority", v as any, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div
        className={`grid gap-4 ${userRole === "employee" ? "grid-cols-1" : "grid-cols-2"}`}
      >
        {userRole !== "employee" && (
          <div>
            <Label className="mb-1">Assign To *</Label>
            <Select
              value={assignedToValue || undefined}
              onValueChange={(v) =>
                setValue("assignedTo", v as any, {
                  shouldValidate: true,
                  shouldDirty: true,
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select assignee" />
              </SelectTrigger>
              <SelectContent>
                {users.map((user: any) => (
                  <SelectItem key={user._id} value={user._id}>
                    {user.name} ({user.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.assignedTo && (
              <p className="mt-1 text-xs text-red-600">
                {errors.assignedTo.message}
              </p>
            )}
          </div>
        )}

        <div>
          <Label className="mb-1">Estimated Hours</Label>
          <Input
            type="number"
            step={0.25}
            min={0.25}
            max={100}
            {...register("estimatedHours", { valueAsNumber: true })}
            placeholder="0.25"
          />
          {errors.estimatedHours && (
            <p className="mt-1 text-xs text-red-600">
              {errors.estimatedHours.message}
            </p>
          )}
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" disabled={isLoading} className="flex-1">
          {isLoading ? "Saving..." : task ? "Update Task" : "Create Task"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="flex-1"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
