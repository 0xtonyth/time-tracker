import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";
import { z } from "zod";
import crypto from "crypto";
import bcrypt from "bcryptjs";

const forgotSchema = z.object({ email: z.string().email() });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }
    const { email } = parsed.data;
    await connectToDatabase();
    const user = await User.findOne({ email });
    if (!user) return NextResponse.json({ success: true });

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = await bcrypt.hash(token, 10);
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordTokenExpiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30 minutes
    await user.save();

    // Mock email by returning token in response in prototype
    return NextResponse.json({ success: true, resetToken: token });
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


