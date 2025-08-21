import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
import { verifyAuthToken } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get("token")?.value;
    if (!token) return NextResponse.json({ user: null }, { status: 200 });

    const payload = verifyAuthToken(token);
    await connectToDatabase();
    const user = await User.findById(payload.id);
    if (!user) return NextResponse.json({ user: null }, { status: 200 });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
}
