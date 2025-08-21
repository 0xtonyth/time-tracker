import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";
import { z } from "zod";
import bcrypt from "bcryptjs";

const resetSchema = z.object({
  token: z.string().min(10),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[a-z]/)
    .regex(/[0-9]/),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const { token, password } = parsed.data;

    await connectToDatabase();
    const user = await User.findOne({
      resetPasswordTokenExpiresAt: { $gt: new Date() },
    });
    if (!user || !user.resetPasswordTokenHash) {
      return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });
    }

    const matches = await bcrypt.compare(token, user.resetPasswordTokenHash);
    if (!matches) return NextResponse.json({ error: "Invalid or expired token" }, { status: 400 });

    user.passwordHash = await bcrypt.hash(password, 10);
    user.resetPasswordTokenHash = undefined;
    user.resetPasswordTokenExpiresAt = undefined;
    await user.save();

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


