import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { TimeEntry } from "@/models/TimeEntry";
import { verifyAuthToken } from "@/lib/auth";
import { createTimeEntrySchema, updateTimeEntrySchema } from "@/lib/validators";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

// GET /api/time-entries - Get time entries with filters
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    await connectToDatabase();

    // Get user from database to verify role and permissions
    const { User } = await import("@/models/User");
    const user = await User.findById(payload.id);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const taskId = searchParams.get("taskId");
    const projectId = searchParams.get("projectId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const userId = searchParams.get("userId");

    // Build filter object based on query parameters
    const filter: any = {};

    if (taskId) filter.taskId = taskId;
    if (projectId) filter.projectId = projectId;
    if (userId) filter.userId = userId;

    // Date range filter - handle timezone issues by creating local dates
    if (startDate || endDate) {
      filter.startTime = {};
      if (startDate) {
        try {
          // Parse date components and create a local date object for start of day
          const [year, month, day] = startDate.split("-").map(Number);
          if (isNaN(year) || isNaN(month) || isNaN(day)) {
            throw new Error("Invalid date format");
          }
          // Create date with local midnight (month is 0-indexed in JS Date)
          const startDateTime = new Date(year, month - 1, day, 0, 0, 0, 0);
          filter.startTime.$gte = startDateTime;
        } catch (err) {
          console.error("Error parsing start date:", err);
          return NextResponse.json(
            { error: "Invalid start date format" },
            { status: 400 }
          );
        }
      }

      if (endDate) {
        try {
          // Parse date components and create a local date object for end of day
          const [year, month, day] = endDate.split("-").map(Number);
          if (isNaN(year) || isNaN(month) || isNaN(day)) {
            throw new Error("Invalid date format");
          }
          // Create date with local end of day (month is 0-indexed in JS Date)
          const endDateTime = new Date(year, month - 1, day, 23, 59, 59, 999);
          filter.startTime.$lte = endDateTime;
        } catch (err) {
          console.error("Error parsing end date:", err);
          return NextResponse.json(
            { error: "Invalid end date format" },
            { status: 400 }
          );
        }
      }
    }

    // If no specific user filter, show only current user's entries (unless admin)
    // This ensures users can only see their own time entries unless they have admin privileges
    if (!userId && user.role !== "admin") {
      filter.userId = user.id;
    }

    const timeEntries = await TimeEntry.find(filter)
      .sort({ startTime: -1 })
      .limit(100);

    return NextResponse.json({ timeEntries });
  } catch (error) {
    console.error("Error fetching time entries:", error);
    return NextResponse.json(
      { error: "Failed to fetch time entries" },
      { status: 500 }
    );
  }
}

// POST /api/time-entries - Create a new time entry
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    await connectToDatabase();

    // Get user from database to verify role and permissions
    const { User } = await import("@/models/User");
    const user = await User.findById(payload.id);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createTimeEntrySchema.parse(body);

    // Calculate duration from range when start/end provided (ignore provided duration)
    // This allows users to specify start/end times and have duration auto-calculated
    let duration = validatedData.duration;
    if (validatedData.startTime && validatedData.endTime) {
      const start = new Date(validatedData.startTime);
      const end = new Date(validatedData.endTime);

      // Validate dates are properly formatted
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

      // Calculate duration in minutes (minimum 1 minute)
      const durationMs = end.getTime() - start.getTime();
      const durationMinutes = Math.round(durationMs / (1000 * 60));
      duration = Math.max(1, durationMinutes);
    }

    // Validate duration is within reasonable limits (1 minute to 24 hours)
    if (duration && (duration < 1 || duration > 24 * 60)) {
      return NextResponse.json(
        { error: "Duration must be between 1 minute and 24 hours" },
        { status: 400 }
      );
    }

    // Create new time entry with calculated duration and user context
    const timeEntry = new TimeEntry({
      ...validatedData,
      userId: user.id,
      duration,
      isManual: true,
      isActive: false,
    });

    await timeEntry.save();

    return NextResponse.json({ timeEntry }, { status: 201 });
  } catch (error) {
    console.error("Error creating time entry:", error);
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Validation error", details: (error as any).errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create time entry" },
      { status: 500 }
    );
  }
}
