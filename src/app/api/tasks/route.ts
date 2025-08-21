import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Task } from "@/models/Task";
import { Project } from "@/models/Project";
import { createTaskSchema } from "@/lib/validators";
import { verifyAuthToken, getAuthCookieName } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/tasks - List tasks with filters
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(getAuthCookieName())?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const assignedTo = searchParams.get("assignedTo");

    const filter: any = {};
    if (projectId) filter.projectId = projectId;
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;

    const tasks = await Task.find(filter)
      .sort({ priority: -1, createdAt: -1 })
      .populate("assignedTo", "name email")
      .lean();

    // Manual population for tasks where assignedTo is still a string (legacy data)
    const { User } = await import("@/models/User");
    const tasksWithUsers = await Promise.all(
      tasks.map(async (task) => {
        if (typeof task.assignedTo === "string") {
          try {
            const user = await User.findById(
              task.assignedTo,
              "name email"
            ).lean();
            return {
              ...task,
              assignedTo: user || task.assignedTo,
            };
          } catch (error) {
            return task;
          }
        }
        return task;
      })
    );

    return NextResponse.json({ tasks: tasksWithUsers });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// POST /api/tasks - Create task
export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(getAuthCookieName())?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    const body = await req.json();
    console.log("Task creation request body:", body);

    const parsed = createTaskSchema.safeParse(body);
    console.log("Task validation result:", parsed);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const {
      title,
      description,
      projectId,
      assignedTo,
      priority,
      estimatedHours,
    } = parsed.data;
    await connectToDatabase();

    // Determine final assignee based on user role
    const finalAssignedTo =
      payload.role === "employee" ? payload.id : assignedTo;

    // Validate assignee requirement for non-employee roles
    if (payload.role !== "employee" && !assignedTo) {
      return NextResponse.json(
        { error: "Assignee is required for admin/manager roles" },
        { status: 400 }
      );
    }

    // Verify project exists
    const project = await Project.findById(projectId).lean();
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // Ensure employees can only assign tasks to themselves
    if (payload.role === "employee" && finalAssignedTo !== payload.id) {
      return NextResponse.json(
        { error: "Employees can only assign tasks to themselves" },
        { status: 403 }
      );
    }

    const task = await Task.create({
      title,
      description,
      projectId,
      assignedTo: finalAssignedTo,
      priority: priority || "medium",
      estimatedHours,
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    console.error("Task creation error:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
