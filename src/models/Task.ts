import mongoose, { Schema, Document, Model } from "mongoose";

export type TaskPriority = "high" | "medium" | "low";
export type TaskStatus = "not-started" | "in-progress" | "completed";

export interface ITask extends Document {
  title: string;
  description: string;
  projectId: string;
  assignedTo: string | any; // Can be string (ID) or populated User object
  priority: TaskPriority;
  status: TaskStatus;
  estimatedHours?: number;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true, index: true },
    description: { type: String, required: true },
    projectId: { type: String, required: true, index: true },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium",
      index: true,
    },
    status: {
      type: String,
      enum: ["not-started", "in-progress", "completed"],
      default: "not-started",
      index: true,
    },
    estimatedHours: { type: Number, min: 0.25, max: 100 },
  },
  { timestamps: true }
);

// Compound index for efficient project + status queries
TaskSchema.index({ projectId: 1, status: 1 });
TaskSchema.index({ assignedTo: 1, status: 1 });

export const Task: Model<ITask> =
  mongoose.models.Task || mongoose.model<ITask>("Task", TaskSchema);
