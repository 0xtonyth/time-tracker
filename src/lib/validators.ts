import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Include at least one uppercase letter")
    .regex(/[a-z]/, "Include at least one lowercase letter")
    .regex(/[0-9]/, "Include at least one number"),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

// Project validation schemas
export const createProjectSchema = z.object({
  name: z.string().min(2, "Project name must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  deadline: z.string().refine((date) => {
    // Accept both datetime-local format (YYYY-MM-DDTHH:mm) and ISO format
    const datetimeLocalPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    return datetimeLocalPattern.test(date) || isoPattern.test(date);
  }, "Invalid deadline format"),
  teamMembers: z.array(z.string()).optional(),
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial().extend({
  status: z.enum(["active", "completed", "on-hold"]).optional(),
});

export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

// Task validation schemas
export const createTaskSchema = z.object({
  title: z.string().min(3, "Task title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  projectId: z.string().min(1, "Project is required"),
  assignedTo: z.string().optional(), // Made optional - will be auto-assigned for employees
  priority: z.enum(["high", "medium", "low"]).optional(),
  estimatedHours: z.number().min(0.25).max(100).optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = createTaskSchema.partial().extend({
  status: z.enum(["not-started", "in-progress", "completed"]).optional(),
});

export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

// Time Entry validation schemas
export const createTimeEntrySchema = z.object({
  taskId: z.string().min(1, "Task is required"),
  projectId: z.string().min(1, "Project is required"),
  startTime: z.string().refine((date) => {
    const datetimeLocalPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    return datetimeLocalPattern.test(date) || isoPattern.test(date);
  }, "Invalid start time format"),
  endTime: z
    .string()
    .refine((date) => {
      const datetimeLocalPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
      const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
      return datetimeLocalPattern.test(date) || isoPattern.test(date);
    }, "Invalid end time format")
    .optional(),
  duration: z
    .number()
    .min(0.25)
    .max(960, "Duration must be between 0.25 and 960 minutes")
    .optional(),
  description: z.string().max(500, "Description too long").optional(),
  isManual: z.boolean().default(false),
});

export type CreateTimeEntryInput = z.infer<typeof createTimeEntrySchema>;

export const updateTimeEntrySchema = createTimeEntrySchema.partial();

export type UpdateTimeEntryInput = z.infer<typeof updateTimeEntrySchema>;

export const startTimerSchema = z.object({
  taskId: z.string().min(1, "Task is required"),
  projectId: z.string().min(1, "Project is required"),
  description: z.string().max(500, "Description too long").optional(),
});

export type StartTimerInput = z.infer<typeof startTimerSchema>;

export const stopTimerSchema = z.object({
  timeEntryId: z.string().min(1, "Time entry ID is required"),
  endTime: z.string().datetime("Invalid end time format").optional(),
});

export type StopTimerInput = z.infer<typeof stopTimerSchema>;

export const pauseTimerSchema = z.object({
  timeEntryId: z.string().min(1, "Time entry ID is required"),
});

export type PauseTimerInput = z.infer<typeof pauseTimerSchema>;

export const resumeTimerSchema = z.object({
  timeEntryId: z.string().min(1, "Time entry ID is required"),
});

export type ResumeTimerInput = z.infer<typeof resumeTimerSchema>;

export const manualTimeEntrySchema = z.object({
  taskId: z.string().min(1, "Task is required"),
  projectId: z.string().min(1, "Project is required"),
  startTime: z.string().refine((date) => {
    const datetimeLocalPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    return datetimeLocalPattern.test(date) || isoPattern.test(date);
  }, "Invalid start time format"),
  endTime: z.string().refine((date) => {
    const datetimeLocalPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    return datetimeLocalPattern.test(date) || isoPattern.test(date);
  }, "Invalid end time format"),
  duration: z
    .number()
    .min(0.25)
    .max(960, "Duration must be between 0.25 and 960 minutes")
    .optional(),
  description: z.string().max(500, "Description too long").optional(),
});

export type ManualTimeEntryInput = z.infer<typeof manualTimeEntrySchema>;
