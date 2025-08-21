import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { TimeEntry } from "@/models/TimeEntry";
import { verifyAuthToken } from "@/lib/auth";
import { pauseTimerSchema } from "@/lib/validators";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

// POST /api/time-entries/pause-timer - Pause an active timer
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
    const validatedData = pauseTimerSchema.parse(body);

    // Find the active timer for the user
    const activeTimer = await TimeEntry.findOne({
      _id: validatedData.timeEntryId,
      userId: user.id,
      isActive: true,
      isPaused: false,
    });

    if (!activeTimer) {
      return NextResponse.json(
        { error: "No active timer found or timer is already paused" },
        { status: 404 }
      );
    }

    // Get current time for pause
    const pauseTime = new Date();

    console.log("Pausing timer:", {
      timerId: activeTimer._id,
      startTime: activeTimer.startTime,
      pauseTime: pauseTime,
      elapsedMs: pauseTime.getTime() - activeTimer.startTime.getTime(),
      elapsedMinutes: Math.round(
        (pauseTime.getTime() - activeTimer.startTime.getTime()) / (1000 * 60)
      ),
      currentTotalPaused: activeTimer.totalPausedDuration || 0,
    });

    // Update the time entry to paused state
    const updatedTimeEntry = await TimeEntry.findByIdAndUpdate(
      activeTimer._id,
      {
        isPaused: true,
        pausedAt: pauseTime,
      },
      { new: true, runValidators: true }
    );

    return NextResponse.json({ timeEntry: updatedTimeEntry });
  } catch (error) {
    console.error("Error pausing timer:", error);
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation error", details: (error as any).errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to pause timer" },
      { status: 500 }
    );
  }
}
