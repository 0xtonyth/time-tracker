import mongoose, { Schema, Document, Model } from "mongoose";

export interface ITimeEntry extends Document {
  userId: string;
  taskId: string;
  projectId: string;
  startTime: Date;
  endTime?: Date;
  duration: number; // in minutes
  description?: string;
  isManual: boolean;
  isActive: boolean; // for running timers
  isPaused: boolean; // for paused timers
  pausedAt?: Date; // when the timer was paused
  totalPausedDuration: number; // total paused time in minutes
  createdAt: Date;
  updatedAt: Date;
}

// Create a completely fresh schema
const TimeEntrySchema = new Schema<ITimeEntry>(
  {
    userId: { type: String, required: true, index: true },
    taskId: { type: String, required: true, index: true },
    projectId: { type: String, required: true, index: true },
    startTime: { type: Date, required: true, index: true },
    endTime: { type: Date },
    duration: { type: Number, required: true, max: 960 }, // No min validation - allow 0 for active timers
    description: { type: String, maxlength: 500 },
    isManual: { type: Boolean, default: false },
    isActive: { type: Boolean, default: false, index: true },
    isPaused: { type: Boolean, default: false, index: true },
    pausedAt: { type: Date },
    totalPausedDuration: { type: Number, default: 0, min: 0 }, // in minutes
  },
  { timestamps: true }
);

// Compound indexes for efficient queries
TimeEntrySchema.index({ userId: 1, startTime: -1 });
TimeEntrySchema.index({ projectId: 1, startTime: -1 });
TimeEntrySchema.index({ taskId: 1, startTime: -1 });
TimeEntrySchema.index({ userId: 1, isActive: 1 });

// Use the standard Mongoose pattern to prevent overwrite errors
export const TimeEntry: Model<ITimeEntry> =
  mongoose.models.TimeEntry ||
  mongoose.model<ITimeEntry>("TimeEntry", TimeEntrySchema);
