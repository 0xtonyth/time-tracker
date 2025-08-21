"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createProjectSchema, CreateProjectInput } from "@/lib/validators";
import { IProject } from "@/models/Project";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ProjectFormProps {
  project?: IProject;
  onSubmit: (data: CreateProjectInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export default function ProjectForm({
  project,
  onSubmit,
  onCancel,
  isLoading = false,
}: ProjectFormProps) {
  const [teamMembers, setTeamMembers] = useState<string[]>(
    project?.teamMembers?.map((member: any) =>
      typeof member === "object" ? member.name : member
    ) || []
  );
  const [newMember, setNewMember] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: project
      ? {
          name: project.name,
          description: project.description,
          deadline: new Date(project.deadline).toISOString().slice(0, 16),
          teamMembers:
            project.teamMembers?.map((member: any) =>
              typeof member === "object" ? member.name : member
            ) || [],
        }
      : {
          deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            .toISOString()
            .slice(0, 16), // 1 week from now
        },
  });

  const addTeamMember = () => {
    if (newMember.trim() && !teamMembers.includes(newMember.trim())) {
      setTeamMembers([...teamMembers, newMember.trim()]);
      setNewMember("");
    }
  };

  const removeTeamMember = (member: string) => {
    setTeamMembers(teamMembers.filter((m) => m !== member));
  };

  const handleFormSubmit = (data: CreateProjectInput) => {
    onSubmit({ ...data, teamMembers });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div>
        <Label className="mb-1">Project Name *</Label>
        <Input
          type="text"
          {...register("name")}
          placeholder="Enter project name"
        />
        {errors.name && (
          <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
        )}
      </div>

      <div>
        <Label className="mb-1">Description *</Label>
        <Textarea
          {...register("description")}
          rows={3}
          placeholder="Describe the project"
        />
        {errors.description && (
          <p className="mt-1 text-xs text-red-600">
            {errors.description.message}
          </p>
        )}
      </div>

      <div>
        <Label className="mb-1">Deadline *</Label>
        <Input type="datetime-local" {...register("deadline")} />
        {errors.deadline && (
          <p className="mt-1 text-xs text-red-600">{errors.deadline.message}</p>
        )}
      </div>

      <div>
        <Label className="mb-1">Team Members</Label>
        <div className="mb-2 flex gap-2">
          <Input
            type="text"
            value={newMember}
            onChange={(e) => setNewMember(e.target.value)}
            placeholder="Enter email or name"
          />
          <Button type="button" onClick={addTeamMember}>
            Add
          </Button>
        </div>

        {teamMembers.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {teamMembers.map((member) => (
              <span
                key={member}
                className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-1 text-sm text-gray-700"
              >
                {member}
                <button
                  type="button"
                  onClick={() => removeTeamMember(member)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" disabled={isLoading} className="flex-1">
          {isLoading
            ? "Saving..."
            : project
              ? "Update Project"
              : "Create Project"}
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
