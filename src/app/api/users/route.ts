import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { User } from "@/models/User";
import { verifyAuthToken, getAuthCookieName } from "@/lib/auth";

export const runtime = "nodejs"; // This route needs Node.js runtime for Mongoose operations
export const dynamic = "force-dynamic"; // Ensure fresh data on each request

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(getAuthCookieName())?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    await connectToDatabase();

    // Only admin and managers can fetch user list for team management
    if (payload.role === "employee") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Fetch all users with essential fields, sorted alphabetically by name
    const users = await User.find({}, "name email role _id").sort({ name: 1 });

    return NextResponse.json({ users });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
