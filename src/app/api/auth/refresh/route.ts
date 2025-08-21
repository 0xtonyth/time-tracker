import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
import { verifyAuthToken, signAuthToken, getAuthCookieName } from "@/lib/auth";

// Simple token refresh that extends session if token is valid
export async function POST(req: NextRequest) {
  try {
    const cookieName = getAuthCookieName();
    const token = req.cookies.get(cookieName)?.value;
    if (!token) return NextResponse.json({ refreshed: false }, { status: 200 });
    const payload = verifyAuthToken(token);
    const newToken = signAuthToken(payload);
    const res = NextResponse.json({ refreshed: true });
    res.cookies.set(cookieName, newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
      sameSite: "lax",
    });
    return res;
  } catch {
    return NextResponse.json({ refreshed: false }, { status: 200 });
  }
}


