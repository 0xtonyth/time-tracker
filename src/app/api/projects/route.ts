import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Project } from "@/models/Project";
import { createProjectSchema } from "@/lib/validators";
import { verifyAuthToken, getAuthCookieName } from "@/lib/auth";

export const runtime = "nodejs";

// GET /api/projects - List projects
export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(getAuthCookieName())?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyAuthToken(token);
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const managerId = searchParams.get("managerId");

    const filter: any = {};
    if (status) filter.status = status;
    if (managerId) filter.managerId = managerId;

    // For employees, show all active projects so they can create tasks
    // In a real app, you might want more granular permissions
    if (payload.role === "employee") {
      // Show all active projects for task creation
      // filter.teamMembers = payload.id; // Commented out for MVP
    }

    const projects = await Project.find(filter)
      .sort({ createdAt: -1 })
      .populate("managerId", "name email")
      .populate("teamMembers", "name email")
      .lean();

    // Manual population for projects where managerId/teamMembers are still strings (legacy data)
    const { User } = await import("@/models/User");
    const projectsWithUsers = await Promise.all(
      projects.map(async (project) => {
        const updatedProject = { ...project };

        // Fix managerId if it's still a string: keep as string id for typing
        if (typeof project.managerId === "string") {
          try {
            const manager = await User.findById(
              project.managerId,
              "name email"
            ).lean();
            if (manager) {
              updatedProject.managerId =
                manager._id?.toString() || project.managerId;
            }
          } catch (error) {
            // Keep original ID if lookup fails
          }
        }

        // Fix teamMembers - replace any string IDs with user objects
        if (Array.isArray(project.teamMembers)) {
          const updatedTeamMembers = await Promise.all(
            project.teamMembers.map(async (member) => {
              if (
                typeof member === "string" &&
                member.match(/^[0-9a-fA-F]{24}$/)
              ) {
                // It's a string that looks like an ObjectId
                try {
                  const user = await User.findById(member, "name email").lean();
                  return user || member;
                } catch (error) {
                  return member;
                }
              }
              return member; // Already populated or not an ObjectId
            })
          );
          // Keep user objects when available so frontend can show names
          updatedProject.teamMembers = updatedTeamMembers as any;
        }

        return updatedProject;
      })
    );

    return NextResponse.json({ projects: projectsWithUsers });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// POST /api/projects - Create project
export async function POST(req: NextRequest) {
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
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { name, description, deadline, teamMembers = [] } = parsed.data;
    await connectToDatabase();

    // Check if project name already exists
    const existing = await Project.findOne({ name }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "Project name already exists" },
        { status: 409 }
      );
    }

    const project = await Project.create({
      name,
      description,
      deadline: new Date(deadline),
      managerId: payload.id,
      teamMembers: [...teamMembers, payload.id], // Include manager in team
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
