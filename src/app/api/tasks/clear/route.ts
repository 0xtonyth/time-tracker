import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Task } from "@/models/Task";
import { verifyAuthToken, getAuthCookieName } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// DELETE /api/tasks/clear - Clear all tasks (for testing)
export async function DELETE(req: NextRequest) {
  try {
    const token = req.cookies.get(getAuthCookieName())?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);

    if (payload.role !== "admin") {
      return NextResponse.json(
        { error: "Only admin can clear all tasks" },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const result = await Task.deleteMany({});

    return NextResponse.json({
      success: true,
      message: `Deleted ${result.deletedCount} tasks`,
    });
  } catch (error) {
    console.error("Error clearing tasks:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
