import mongoose, { Schema, Document, Model } from "mongoose";

export type UserRole = "admin" | "manager" | "employee";

export interface IUser extends Document {
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  department?: string;
  resetPasswordTokenHash?: string;
  resetPasswordTokenExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "manager", "employee"], default: "employee", index: true },
    department: { type: String },
    resetPasswordTokenHash: { type: String },
    resetPasswordTokenExpiresAt: { type: Date },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);


