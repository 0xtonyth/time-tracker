import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Project } from "@/models/Project";
import { updateProjectSchema } from "@/lib/validators";
import { verifyAuthToken, getAuthCookieName } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/projects/[id] - Get project details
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

    const project = await Project.findById(params.id)
      .populate("managerId", "name email")
      .populate("teamMembers", "name email")
      .lean();
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const { User } = await import("@/models/User");
    const updatedProject = { ...project };

    if (typeof project.managerId === "string") {
      try {
        const manager = await User.findById(
          project.managerId,
          "name email"
        ).lean();
        updatedProject.managerId =
          manager?._id?.toString() || project.managerId;
      } catch (error) {}
    }

    if (Array.isArray(project.teamMembers)) {
      const updatedTeamMembers = await Promise.all(
        project.teamMembers.map(async (member) => {
          if (typeof member === "string" && member.match(/^[0-9a-fA-F]{24}$/)) {
            try {
              const user = await User.findById(member, "name email").lean();
              return user || member;
            } catch (error) {
              return member;
            }
          }
          return member;
        })
      );
      updatedProject.teamMembers = updatedTeamMembers.map((member) =>
        typeof member === "string"
          ? member
          : (member as any)._id?.toString() || member
      ) as string[];
    }

    if (
      payload.role === "employee" &&
      !project.teamMembers.includes(payload.id)
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    return NextResponse.json({ project: updatedProject });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// PUT /api/projects/[id] - Update project
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = req.cookies.get(getAuthCookieName())?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    if (payload.role === "employee") {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = updateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const project = await Project.findById(params.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (project.managerId !== payload.id && payload.role !== "admin") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const updateData: any = {};
    if (parsed.data.name) updateData.name = parsed.data.name;
    if (parsed.data.description)
      updateData.description = parsed.data.description;
    if (parsed.data.deadline)
      updateData.deadline = new Date(parsed.data.deadline);
    if (parsed.data.status) updateData.status = parsed.data.status;
    if (parsed.data.teamMembers)
      updateData.teamMembers = parsed.data.teamMembers;

    if (updateData.name && updateData.name !== project.name) {
      const existing = await Project.findOne({
        name: updateData.name,
        _id: { $ne: params.id },
      }).lean();
      if (existing) {
        return NextResponse.json(
          { error: "Project name already exists" },
          { status: 409 }
        );
      }
    }

    const updatedProject = await Project.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate("managerId", "name email")
      .populate("teamMembers", "name email")
      .lean();

    if (!updatedProject) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const { User } = await import("@/models/User");
    const finalProject = { ...updatedProject };

    if (typeof updatedProject.managerId === "string") {
      try {
        const manager = await User.findById(
          updatedProject.managerId,
          "name email"
        ).lean();
        finalProject.managerId =
          manager?._id?.toString() || updatedProject.managerId;
      } catch (error) {}
    }

    if (Array.isArray(updatedProject.teamMembers)) {
      const updatedTeamMembers = await Promise.all(
        updatedProject.teamMembers.map(async (member) => {
          if (typeof member === "string" && member.match(/^[0-9a-fA-F]{24}$/)) {
            try {
              const user = await User.findById(member, "name email").lean();
              return user || member;
            } catch (error) {
              return member;
            }
          }
          return member;
        })
      );
      finalProject.teamMembers = updatedTeamMembers.map((member) =>
        typeof member === "string"
          ? member
          : (member as any)._id?.toString() || member
      ) as string[];
    }

    return NextResponse.json({ project: finalProject });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// DELETE /api/projects/[id] - Delete project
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
    if (payload.role === "employee") {
      return NextResponse.json(
        { error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const project = await Project.findById(params.id);
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    if (project.managerId !== payload.id && payload.role !== "admin") {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    await Project.findByIdAndDelete(params.id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
