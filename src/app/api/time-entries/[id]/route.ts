import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { TimeEntry } from "@/models/TimeEntry";
import { verifyAuthToken } from "@/lib/auth";
import { updateTimeEntrySchema } from "@/lib/validators";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

// PUT /api/time-entries/[id] - Update a time entry
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const timeEntry = await TimeEntry.findById(params.id);
    if (!timeEntry) {
      return NextResponse.json(
        { error: "Time entry not found" },
        { status: 404 }
      );
    }

    // Only allow users to edit their own entries (unless admin/manager)
    if (
      timeEntry.userId !== user.id &&
      user.role !== "admin" &&
      user.role !== "manager"
    ) {
      return NextResponse.json(
        { error: "Forbidden - you can only edit your own time entries" },
        { status: 403 }
      );
    }

    // Only allow editing within 24 hours (unless admin/manager)
    const hoursSinceCreation =
      (Date.now() - timeEntry.createdAt.getTime()) / (1000 * 60 * 60);
    if (
      hoursSinceCreation > 24 &&
      user.role !== "admin" &&
      user.role !== "manager"
    ) {
      return NextResponse.json(
        { error: "Time entries can only be edited within 24 hours" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validatedData = updateTimeEntrySchema.parse(body);

    // Calculate duration if start/end times are updated
    if (validatedData.startTime && validatedData.endTime) {
      const start = new Date(validatedData.startTime);
      const end = new Date(validatedData.endTime);

      // Validate that dates are valid
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return NextResponse.json(
          { error: "Invalid start or end time format" },
          { status: 400 }
        );
      }

      // Validate that end time is after start time
      if (end <= start) {
        return NextResponse.json(
          { error: "End time must be after start time" },
          { status: 400 }
        );
      }

      // Calculate duration in minutes
      const durationMs = end.getTime() - start.getTime();
      const durationMinutes = Math.round(durationMs / (1000 * 60));

      // Enforce minimum duration (15 minutes = 0.25 hours)
      validatedData.duration = Math.max(15, durationMinutes);
    }

    const updatedTimeEntry = await TimeEntry.findByIdAndUpdate(
      params.id,
      validatedData,
      { new: true, runValidators: true }
    );

    return NextResponse.json({ timeEntry: updatedTimeEntry });
  } catch (error) {
    console.error("Error updating time entry:", error);
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation error", details: (error as any).errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update time entry" },
      { status: 500 }
    );
  }
}

// DELETE /api/time-entries/[id] - Delete a time entry
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const timeEntry = await TimeEntry.findById(params.id);
    if (!timeEntry) {
      return NextResponse.json(
        { error: "Time entry not found" },
        { status: 404 }
      );
    }

    // Only allow users to delete their own entries (unless admin/manager)
    if (
      timeEntry.userId !== user.id &&
      user.role !== "admin" &&
      user.role !== "manager"
    ) {
      return NextResponse.json(
        { error: "Forbidden - you can only delete your own time entries" },
        { status: 403 }
      );
    }

    // Only allow deletion within 24 hours (unless admin/manager)
    const hoursSinceCreation =
      (Date.now() - timeEntry.createdAt.getTime()) / (1000 * 60 * 60);
    if (
      hoursSinceCreation > 24 &&
      user.role !== "admin" &&
      user.role !== "manager"
    ) {
      return NextResponse.json(
        { error: "Time entries can only be deleted within 24 hours" },
        { status: 400 }
      );
    }

    await TimeEntry.findByIdAndDelete(params.id);

    return NextResponse.json({ message: "Time entry deleted successfully" });
  } catch (error) {
    console.error("Error deleting time entry:", error);
    return NextResponse.json(
      { error: "Failed to delete time entry" },
      { status: 500 }
    );
  }
}
