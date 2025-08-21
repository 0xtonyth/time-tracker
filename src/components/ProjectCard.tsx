"use client";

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
import { formatDistanceToNow } from "date-fns";
import {
  Folder,
  Calendar,
  Users as UsersIcon,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
} from "lucide-react";

interface ProjectCardProps {
  project: IProject;
  onEdit?: (project: IProject) => void;
  onDelete?: (projectId: string) => void;
  canEdit?: boolean;
}

const statusColors = {
  active: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  "on-hold": "bg-yellow-100 text-yellow-800",
} as const;

const StatusIcon: Record<string, JSX.Element> = {
  active: <PlayCircle className="mr-1 h-3.5 w-3.5" />,
  completed: <CheckCircle2 className="mr-1 h-3.5 w-3.5" />,
  "on-hold": <PauseCircle className="mr-1 h-3.5 w-3.5" />,
};

export default function ProjectCard({
  project,
  onEdit,
  onDelete,
  canEdit = false,
}: ProjectCardProps) {
  const isOverdue =
    new Date(project.deadline) < new Date() && project.status === "active";

  return (
    <div className="rounded-lg border p-4 transition-shadow hover:shadow-md">
      <div className="mb-3 flex items-start justify-between">
        <h3 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <Folder className="h-5 w-5 text-blue-600" /> {project.name}
        </h3>
        <span
          className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${statusColors[project.status]}`}
        >
          {StatusIcon[project.status]}
          <span className="capitalize">{project.status}</span>
        </span>
      </div>

      <p className="mb-3 line-clamp-2 text-sm text-gray-600">
        {project.description}
      </p>

      <div className="flex items-center justify-between text-sm text-gray-500">
        <span
          className={`inline-flex items-center ${isOverdue ? "font-medium text-red-600" : ""}`}
        >
          <Calendar className="mr-1 h-4 w-4" />
          Due{" "}
          {formatDistanceToNow(new Date(project.deadline), { addSuffix: true })}
        </span>

        {canEdit && (
          <div className="flex gap-2">
            {onEdit && (
              <Button variant="outline" onClick={() => onEdit(project)}>
                Edit
              </Button>
            )}
            {onDelete && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">Delete</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete project?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone and will remove the project
                      and its related data.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel asChild>
                      <Button variant="outline">Cancel</Button>
                    </AlertDialogCancel>
                    <AlertDialogAction asChild>
                      <Button
                        variant="destructive"
                        onClick={() => onDelete(project.id || project._id)}
                      >
                        Confirm Delete
                      </Button>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 border-t border-gray-100 pt-3">
        <div className="text-xs text-gray-500">
          <span className="inline-flex items-center font-medium">
            <UsersIcon className="mr-1 h-4 w-4" /> Team (
            {project.teamMembers.length}):
          </span>
          <div className="mt-1 flex flex-wrap gap-1">
            {project.teamMembers.length > 0 ? (
              project.teamMembers.map((member: any) => (
                <span
                  key={member._id || member}
                  className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-700"
                >
                  {typeof member === "object" ? member.name : member}
                </span>
              ))
            ) : (
              <span className="text-gray-400">No team members assigned</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
