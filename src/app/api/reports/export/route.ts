import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { TimeEntry } from "@/models/TimeEntry";
import { Task } from "@/models/Task";
import { Project } from "@/models/Project";
import { User } from "@/models/User";
import { verifyAuthToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

// POST /api/reports/export - Export time tracking data to CSV
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    await connectToDatabase();

    // Get user from database
    const user = await User.findById(payload.id);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { startDate, endDate, projectId, userId } = body;

    const filter: any = {};

    if (startDate || endDate) {
      filter.startTime = {};
      if (startDate) filter.startTime.$gte = new Date(startDate);
      if (endDate) filter.startTime.$lte = new Date(endDate);
    }

    if (projectId) filter.projectId = projectId;
    if (userId) filter.userId = userId;

    if (!userId && user.role !== "admin") {
      filter.userId = user.id;
    }

    const timeEntries = await TimeEntry.find(filter)
      .sort({ startTime: -1 })
      .populate("userId", "name email")
      .populate("taskId", "title")
      .populate("projectId", "name");

    const taskIds = Array.from(
      new Set(timeEntries.map((te) => (te.taskId as any)._id))
    );
    const projectIds = Array.from(
      new Set(timeEntries.map((te) => (te.projectId as any)._id))
    );

    const tasks = await Task.find({ _id: { $in: taskIds } });
    const projects = await Project.find({ _id: { $in: projectIds } });

    // Generate CSV content
    const csvHeaders = [
      "Date",
      "Start Time",
      "End Time",
      "Duration (minutes)",
      "Duration (hours)",
      "Project",
      "Task",
      "User",
      "Description",
      "Entry Type",
    ];

    const csvRows = timeEntries.map((te) => {
      const startDate = new Date(te.startTime);
      const endDate = te.endTime ? new Date(te.endTime) : null;

      return [
        startDate.toISOString().split("T")[0],
        startDate.toLocaleTimeString(),
        endDate ? endDate.toLocaleTimeString() : "",
        te.duration,
        (te.duration / 60).toFixed(2),
        (te.projectId as any).name || "",
        (te.taskId as any).title || "",
        (te.userId as any).name || "",
        te.description || "",
        te.isManual ? "Manual" : "Timer",
      ]
        .map((field) => `"${field}"`)
        .join(",");
    });

    const csvContent = [csvHeaders.join(","), ...csvRows].join("\n");

    const response = new NextResponse(csvContent);
    response.headers.set("Content-Type", "text/csv");
    response.headers.set(
      "Content-Disposition",
      `attachment; filename="time-tracking-export-${new Date().toISOString().split("T")[0]}.csv"`
    );

    return response;
  } catch (error) {
    console.error("Error exporting time tracking data:", error);
    return NextResponse.json(
      { error: "Failed to export data" },
      { status: 500 }
    );
  }
}
