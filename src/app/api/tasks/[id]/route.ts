import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Task } from "@/models/Task";
import { Project } from "@/models/Project";
import { updateTaskSchema } from "@/lib/validators";
import { verifyAuthToken, getAuthCookieName } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/tasks/[id] - Get task details
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = req.cookies.get(getAuthCookieName())?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    await connectToDatabase();

    const task = await Task.findById(params.id).lean();
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const project = await Project.findById(task.projectId).lean();
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (
      payload.role === "employee" &&
      !project.teamMembers.includes(payload.id)
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    return NextResponse.json({ task });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// PUT /api/tasks/[id] - Update task
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    console.log("PUT /api/tasks/[id] - Task ID:", params.id);

    const token = req.cookies.get(getAuthCookieName())?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    const body = await req.json();
    console.log("Task update request body:", body);
    const parsed = updateTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const task = await Task.findById(params.id);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Role-based edit permissions:
    // - Admin: Can edit any task
    // - Manager: Can edit any task
    // - Employee: Can only edit tasks assigned to them
    const isTaskOwner = task.assignedTo.toString() === payload.id;
    const canEdit =
      payload.role === "admin" || payload.role === "manager" || isTaskOwner;

    console.log("Permission check:", {
      userRole: payload.role,
      userId: payload.id,
      taskAssignedTo: task.assignedTo.toString(),
      isTaskOwner,
      canEdit,
    });

    if (!canEdit) {
      return NextResponse.json(
        { error: "You can only edit tasks assigned to you" },
        { status: 403 }
      );
    }

    if (
      parsed.data.assignedTo &&
      payload.role === "employee" &&
      parsed.data.assignedTo !== payload.id
    ) {
      return NextResponse.json(
        { error: "Employees cannot reassign tasks to other users" },
        { status: 403 }
      );
    }

    const updateData: any = {};
    if (parsed.data.title) updateData.title = parsed.data.title;
    if (parsed.data.description)
      updateData.description = parsed.data.description;
    if (parsed.data.assignedTo) updateData.assignedTo = parsed.data.assignedTo;
    if (parsed.data.priority) updateData.priority = parsed.data.priority;
    if (parsed.data.status) updateData.status = parsed.data.status;
    if (parsed.data.estimatedHours !== undefined)
      updateData.estimatedHours = parsed.data.estimatedHours;

    const updatedTask = await Task.findByIdAndUpdate(params.id, updateData, {
      new: true,
      runValidators: true,
    }).lean();

    return NextResponse.json({ task: updatedTask });
  } catch (err) {
    console.error("Task update error:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// DELETE /api/tasks/[id] - Delete task
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = req.cookies.get(getAuthCookieName())?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    await connectToDatabase();

    const task = await Task.findById(params.id);
    if (!task) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Role-based deletion permissions:
    // - Admin: Can delete any task
    // - Manager: Can delete any task
    // - Employee: Cannot delete tasks (only admin/manager can)
    if (payload.role !== "admin" && payload.role !== "manager") {
      return NextResponse.json(
        { error: "Only admin and managers can delete tasks" },
        { status: 403 }
      );
    }

    await Task.findByIdAndDelete(params.id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
