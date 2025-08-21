import mongoose, { Schema, Document, Model } from "mongoose";

export type ProjectStatus = "active" | "completed" | "on-hold";

export interface IProject extends Document {
  name: string;
  description: string;
  deadline: Date;
  status: ProjectStatus;
  managerId: string;
  teamMembers: string[];
  createdAt: Date;
  updatedAt: Date;
}

const ProjectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, index: true },
    description: { type: String, required: true },
    deadline: { type: Date, required: true, index: true },
    status: { type: String, enum: ["active", "completed", "on-hold"], default: "active", index: true },
    managerId: { type: String, required: true, index: true },
    teamMembers: [{ type: String, index: true }],
  },
  { timestamps: true }
);

export const Project: Model<IProject> =
  mongoose.models.Project || mongoose.model<IProject>("Project", ProjectSchema);
