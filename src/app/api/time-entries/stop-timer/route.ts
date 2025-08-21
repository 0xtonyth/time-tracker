import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { TimeEntry } from "@/models/TimeEntry";
import { verifyAuthToken } from "@/lib/auth";
import { stopTimerSchema } from "@/lib/validators";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

// POST /api/time-entries/stop-timer - Stop an active timer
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
    const validatedData = stopTimerSchema.parse(body);

    // Find the active timer for the user
    const activeTimer = await TimeEntry.findOne({
      _id: validatedData.timeEntryId,
      userId: user.id,
      isActive: true,
    });

    if (!activeTimer) {
      return NextResponse.json(
        { error: "No active timer found" },
        { status: 404 }
      );
    }

    const endTime = validatedData.endTime
      ? new Date(validatedData.endTime)
      : new Date();

    // Calculate total duration excluding paused time (second-level precision)
    const totalElapsedMs = endTime.getTime() - activeTimer.startTime.getTime();
    const totalElapsedSeconds = Math.round(totalElapsedMs / 1000);

    // If timer is currently paused, add the current pause duration
    let totalPausedDuration = activeTimer.totalPausedDuration || 0; // in minutes (fractional)
    if (activeTimer.isPaused && activeTimer.pausedAt) {
      const pausedMs = endTime.getTime() - activeTimer.pausedAt.getTime();
      const currentPauseSeconds = Math.round(pausedMs / 1000);
      const currentPauseMinutes = currentPauseSeconds / 60;
      totalPausedDuration += currentPauseMinutes;
    }

    // Final duration = total elapsed - total paused time (store whole minutes)
    const totalPausedSeconds = Math.round((totalPausedDuration || 0) * 60);
    const netSeconds = Math.max(0, totalElapsedSeconds - totalPausedSeconds);
    const duration = Math.max(0, Math.round(netSeconds / 60));

    // Update the time entry
    const updatedTimeEntry = await TimeEntry.findByIdAndUpdate(
      activeTimer._id,
      {
        endTime,
        duration,
        isActive: false,
        isPaused: false,
        pausedAt: undefined,
        totalPausedDuration,
      },
      { new: true, runValidators: true }
    );

    return NextResponse.json({ timeEntry: updatedTimeEntry });
  } catch (error) {
    console.error("Error stopping timer:", error);
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation error", details: (error as any).errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to stop timer" },
      { status: 500 }
    );
  }
}
