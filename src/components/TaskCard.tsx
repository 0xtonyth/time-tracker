"use client";

import { ITask } from "@/models/Task";
import { IProject } from "@/models/Project";
import { Button } from "@/components/ui/button";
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
import { Briefcase, Flag, User as UserIcon } from "lucide-react";

interface TaskCardProps {
  task: ITask;
  project?: IProject;
  onEdit?: (task: ITask) => void;
  onDelete?: (taskId: string) => void;
  onStatusChange?: (taskId: string, status: string) => void;
  canEdit?: boolean;
  userRole?: string;
  currentUserId?: string;
}

const priorityColors = {
  high: "bg-red-100 text-red-800",
  medium: "bg-yellow-100 text-yellow-800",
  low: "bg-green-100 text-green-800",
};

const statusColors = {
  "not-started": "bg-gray-100 text-gray-800",
  "in-progress": "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
};

export default function TaskCard({
  task,
  project,
  onEdit,
  onDelete,
  onStatusChange,
  canEdit = false,
  userRole = "employee",
  currentUserId,
}: TaskCardProps) {
  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (onStatusChange) {
      onStatusChange(task._id || task.id, e.target.value);
    }
  };

  const isTaskOwner =
    currentUserId ===
    (typeof task.assignedTo === "object"
      ? task.assignedTo._id
      : task.assignedTo);
  const isAdmin = userRole === "admin";
  const isManager = userRole === "manager";

  const canEditTask = isAdmin || isManager || isTaskOwner;
  const canDeleteTask = isAdmin || isManager;
  const canChangeStatus = canEditTask;

  return (
    <div className="rounded-lg border bg-white p-4 transition-shadow hover:shadow-md">
      <div className="mb-3 flex items-start justify-between">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <Briefcase className="h-5 w-5 text-blue-600" /> {task.title}
        </h3>
        <div className="flex gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${priorityColors[task.priority]}`}
          >
            <Flag className="mr-1 h-3.5 w-3.5" /> {task.priority}
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium capitalize ${statusColors[task.status]}`}
          >
            {task.status}
          </span>
        </div>
      </div>

      <p className="mb-3 line-clamp-2 text-sm text-gray-600">
        {task.description}
      </p>

      <div className="mb-3 space-y-2">
        {project && (
          <div className="text-xs text-gray-500">
            Project: <span className="font-medium">{project.name}</span>
          </div>
        )}
        {task.estimatedHours && (
          <div className="text-xs text-gray-500">
            Estimated:{" "}
            <span className="font-medium">{task.estimatedHours}h</span>
          </div>
        )}
      </div>

      <div className="mb-3 text-sm text-gray-500">
        <span className="inline-flex items-center gap-1">
          <UserIcon className="h-4 w-4" /> Assigned to:
        </span>{" "}
        <span className="ml-1 inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
          {typeof task.assignedTo === "object" && task.assignedTo?.name
            ? task.assignedTo.name
            : task.assignedTo}
        </span>
      </div>

      {(canEdit || canEditTask) && (
        <div className="space-y-2">
          {onStatusChange && canChangeStatus && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Status:</span>
              <select
                value={task.status}
                onChange={handleStatusChange}
                className="flex-1 rounded border px-2 py-1 text-xs"
              >
                <option value="not-started">Not Started</option>
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {(isTaskOwner || isAdmin || isManager) && (
              <Button asChild variant="outline">
                <a href={`/time-tracking?task=${task._id || task.id}`}>
                  Track Time
                </a>
              </Button>
            )}
            {onEdit && canEditTask && (
              <Button variant="outline" onClick={() => onEdit(task)}>
                Edit
              </Button>
            )}
            {onDelete && canDeleteTask && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Delete</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete task?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone and will remove the task and
                      its data.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel asChild>
                      <Button variant="outline">Cancel</Button>
                    </AlertDialogCancel>
                    <AlertDialogAction asChild>
                      <Button
                        variant="destructive"
                        onClick={() => onDelete(task._id || task.id)}
                      >
                        Confirm Delete
                      </Button>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
