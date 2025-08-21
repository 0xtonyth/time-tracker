"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { ITimeEntry } from "@/models/TimeEntry";
import { ITask } from "@/models/Task";
import { IProject } from "@/models/Project";
import { UpdateTimeEntryInput } from "@/lib/validators";
import {
  Clock,
  User as UserIcon,
  PauseCircle,
  PlayCircle,
  FileText,
} from "lucide-react";

interface TimeEntryCardProps {
  timeEntry: ITimeEntry;
  task: ITask;
  project: IProject;
  canEdit?: boolean;
  onEdit?: (timeEntry: ITimeEntry) => void;
  onDelete?: (id: string) => void;
}

export default function TimeEntryCard({
  timeEntry,
  task,
  project,
  canEdit = false,
  onEdit,
  onDelete,
}: TimeEntryCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<UpdateTimeEntryInput>({
    startTime: (() => {
      try {
        let date: Date;
        if (timeEntry.startTime instanceof Date) {
          date = timeEntry.startTime;
        } else {
          date = new Date(timeEntry.startTime);
          if (isNaN(date.getTime())) {
            return new Date().toISOString().slice(0, 16);
          }
        }
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");
        return `${year}-${month}-${day}T${hours}:${minutes}`;
      } catch {
        return new Date().toISOString().slice(0, 16);
      }
    })(),
    endTime: (() => {
      try {
        if (!timeEntry.endTime) return "";
        let date: Date;
        if (timeEntry.endTime instanceof Date) {
          date = timeEntry.endTime;
        } else {
          date = new Date(timeEntry.endTime);
          if (isNaN(date.getTime())) {
            return "";
          }
        }
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");
        return `${year}-${month}-${day}T${hours}:${minutes}`;
      } catch {
        return "";
      }
    })(),
    duration: (() => {
      if (timeEntry.duration < 1 && timeEntry.duration > 0) {
        return Math.round(timeEntry.duration * 60 * 100) / 100;
      }
      return timeEntry.duration;
    })(),
    description: timeEntry.description || "",
  });

  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTimeEntryInput }) =>
      api.put(`/time-entries/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      setIsEditing(false);
    },
    onError: (error: any) => {
      if (error.response?.data?.error) {
        alert(error.response.data.error);
      } else {
        alert("Failed to update time entry");
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/time-entries/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      onDelete?.(timeEntry._id || timeEntry.id);
    },
    onError: () => {
      alert("Failed to delete time entry");
    },
  });

  const handleSave = () => {
    updateMutation.mutate({
      id: timeEntry._id || timeEntry.id,
      data: editData,
    });
  };

  const handleCancel = () => {
    setEditData({
      startTime: (() => {
        try {
          let date: Date;
          if (timeEntry.startTime instanceof Date) {
            date = timeEntry.startTime;
          } else {
            date = new Date(timeEntry.startTime);
            if (isNaN(date.getTime())) {
              return new Date().toISOString().slice(0, 16);
            }
          }
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          const hours = String(date.getHours()).padStart(2, "0");
          const minutes = String(date.getMinutes()).padStart(2, "0");
          return `${year}-${month}-${day}T${hours}:${minutes}`;
        } catch {
          return new Date().toISOString().slice(0, 16);
        }
      })(),
      endTime: (() => {
        try {
          if (!timeEntry.endTime) return "";
          let date: Date;
          if (timeEntry.endTime instanceof Date) {
            date = timeEntry.endTime;
          } else {
            date = new Date(timeEntry.endTime);
            if (isNaN(date.getTime())) {
              return "";
            }
          }
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          const hours = String(date.getHours()).padStart(2, "0");
          const minutes = String(date.getMinutes()).padStart(2, "0");
          return `${year}-${month}-${day}T${hours}:${minutes}`;
        } catch {
          return "";
        }
      })(),
      duration: (() => {
        if (timeEntry.duration < 1 && timeEntry.duration > 0) {
          return Math.round(timeEntry.duration * 60 * 100) / 100;
        }
        return timeEntry.duration;
      })(),
      description: timeEntry.description || "",
    });
    setIsEditing(false);
  };

  const handleDelete = () => {
    deleteMutation.mutate(timeEntry._id || timeEntry.id);
  };

  const statusClasses: Record<string, string> = {
    "not-started": "bg-gray-100 text-gray-800",
    "in-progress": "bg-blue-100 text-blue-800",
    completed: "bg-green-100 text-green-800",
  };

  const accentBorder = timeEntry.isActive
    ? "border-l-4 border-l-blue-500"
    : timeEntry.isPaused
      ? "border-l-4 border-l-yellow-500"
      : timeEntry.isManual
        ? "border-l-4 border-l-purple-500"
        : "";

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

  const formatDateTime = (date: Date | string) => {
    try {
      let dateObj: Date;
      if (date instanceof Date) {
        dateObj = date;
      } else {
        dateObj = new Date(date);
        if (isNaN(dateObj.getTime())) {
          return "Invalid Date";
        }
      }
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(dateObj);
    } catch {
      return "Invalid Date";
    }
  };

  if (isEditing) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="startTime">Start Time</Label>
              <Input
                id="startTime"
                type="datetime-local"
                value={editData.startTime}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    startTime: e.target.value,
                  }))
                }
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="endTime">End Time</Label>
              <Input
                id="endTime"
                type="datetime-local"
                value={editData.endTime}
                onChange={(e) =>
                  setEditData((prev) => ({ ...prev, endTime: e.target.value }))
                }
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="duration">Duration (minutes)</Label>
              <Input
                id="duration"
                type="number"
                value={editData.duration}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    duration: parseFloat(e.target.value) || 0,
                  }))
                }
                min="0.25"
                max="960"
                step="0.25"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={editData.description}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                rows={2}
              />
            </div>

            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`transition-shadow hover:shadow-md ${accentBorder}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-medium text-gray-900">
              <Clock className="h-4 w-4 text-blue-600" /> {task.title}
            </h3>
            <p className="text-muted-foreground text-sm">{project.name}</p>
          </div>
          <div className="text-right">
            <div className="text-xl font-semibold text-blue-600">
              {formatDuration(timeEntry.duration)}
            </div>
            <div className="text-muted-foreground inline-flex items-center justify-end gap-1 text-xs">
              {timeEntry.isManual ? (
                <>
                  <FileText className="h-3.5 w-3.5" /> Manual Entry
                </>
              ) : timeEntry.isPaused ? (
                <>
                  <PauseCircle className="h-3.5 w-3.5 text-yellow-600" /> Paused
                </>
              ) : (
                <>
                  <PlayCircle className="h-3.5 w-3.5 text-blue-600" /> Active
                </>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted-foreground inline-flex items-center gap-1">
            <UserIcon className="h-4 w-4" /> Assignee:
          </span>
          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-800">
            {typeof task.assignedTo === "object" &&
            (task.assignedTo as any)?.name
              ? (task.assignedTo as any).name
              : typeof task.assignedTo === "string"
                ? task.assignedTo
                : "Unassigned"}
          </span>
          <span className="text-muted-foreground">Status:</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs capitalize ${
              statusClasses[task.status] || "bg-gray-100 text-gray-800"
            }`}
          >
            {task.status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-muted-foreground">Start</div>
            <div className="font-medium">
              {formatDateTime(timeEntry.startTime)}
            </div>
          </div>
          {timeEntry.endTime && (
            <div>
              <div className="text-muted-foreground">End</div>
              <div className="font-medium">
                {formatDateTime(timeEntry.endTime)}
              </div>
            </div>
          )}
        </div>

        {timeEntry.description && (
          <p className="bg-muted rounded p-3 text-sm">
            {timeEntry.description}
          </p>
        )}
      </CardContent>

      {canEdit && (
        <CardFooter className="flex justify-end space-x-2 border-t pt-4">
          <Button variant="outline" onClick={() => setIsEditing(true)}>
            Edit
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={deleteMutation.isPending}>
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete time entry?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete the
                  time entry and remove the data from our servers.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel asChild>
                  <Button variant="outline">Cancel</Button>
                </AlertDialogCancel>
                <AlertDialogAction asChild>
                  <Button variant="destructive" onClick={handleDelete}>
                    Confirm Delete
                  </Button>
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      )}
    </Card>
  );
}
