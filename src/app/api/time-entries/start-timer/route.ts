import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { TimeEntry } from "@/models/TimeEntry";
import { verifyAuthToken } from "@/lib/auth";
import { startTimerSchema } from "@/lib/validators";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

// POST /api/time-entries/start-timer - Start a timer for a task
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    await connectToDatabase();

    // Get user from database
    const { User } = await import("@/models/User");
    const user = await User.findById(payload.id);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = startTimerSchema.parse(body);

    // Check if user already has an active timer
    const activeTimer = await TimeEntry.findOne({
      userId: user.id,
      isActive: true,
    });

    if (activeTimer) {
      return NextResponse.json(
        { error: "You already have an active timer. Please stop it first." },
        { status: 400 }
      );
    }

    // Get current time for timer start
    const startTime = new Date();

    console.log("Starting new timer:", {
      userId: user.id,
      taskId: validatedData.taskId,
      projectId: validatedData.projectId,
      startTime: startTime,
      hasDescription: !!validatedData.description,
    });

    // Create new active time entry
    const timeEntry = new TimeEntry({
      userId: user.id,
      taskId: validatedData.taskId,
      projectId: validatedData.projectId,
      startTime: startTime,
      duration: 0,
      description: validatedData.description,
      isManual: false,
      isActive: true,
      isPaused: false,
      totalPausedDuration: 0,
    });

    await timeEntry.save();

    return NextResponse.json({ timeEntry }, { status: 201 });
  } catch (error) {
    console.error("Error starting timer:", error);

    // Log detailed error information
    if (error instanceof Error) {
      console.error("Error name:", error.name);
      console.error("Error message:", error.message);
      if ((error as any).errors) {
        console.error(
          "Validation errors:",
          JSON.stringify((error as any).errors, null, 2)
        );
      }
    }

    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation error", details: (error as any).errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to start timer" },
      { status: 500 }
    );
  }
}
