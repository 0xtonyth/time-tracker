import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { TimeEntry } from "@/models/TimeEntry";
import { verifyAuthToken } from "@/lib/auth";
import { resumeTimerSchema } from "@/lib/validators";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

// POST /api/time-entries/resume-timer - Resume a paused timer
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
    const validatedData = resumeTimerSchema.parse(body);

    // Find the paused timer for the user
    const pausedTimer = await TimeEntry.findOne({
      _id: validatedData.timeEntryId,
      userId: user.id,
      isActive: true,
      isPaused: true,
    });

    if (!pausedTimer) {
      return NextResponse.json(
        { error: "No paused timer found" },
        { status: 404 }
      );
    }

    // Calculate paused duration and add to total (seconds precision, stored as fractional minutes)
    const now = new Date();
    let pausedSeconds = 0;
    if (pausedTimer.pausedAt) {
      pausedSeconds = Math.round(
        (now.getTime() - pausedTimer.pausedAt.getTime()) / 1000
      );
    }
    const pausedMinutes = pausedSeconds / 60;

    const newTotalPausedDuration =
      (pausedTimer.totalPausedDuration || 0) + pausedMinutes;

    console.log("Resume timer calculation:", {
      pausedAt: pausedTimer.pausedAt,
      now,
      pausedSeconds,
      pausedMinutes,
      previousTotalPausedMinutes: pausedTimer.totalPausedDuration || 0,
      newTotalPausedDurationMinutes: newTotalPausedDuration,
    });

    // Update the time entry to resume state
    const updatedTimeEntry = await TimeEntry.findByIdAndUpdate(
      pausedTimer._id,
      {
        isPaused: false,
        pausedAt: undefined,
        totalPausedDuration: newTotalPausedDuration,
      },
      { new: true, runValidators: true }
    );

    return NextResponse.json({ timeEntry: updatedTimeEntry });
  } catch (error) {
    console.error("Error resuming timer:", error);
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation error", details: (error as any).errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to resume timer" },
      { status: 500 }
    );
  }
}
