import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { verifyAuthToken } from "@/lib/auth";

// Force dynamic rendering for this route
export const dynamic = "force-dynamic";

// GET /api/users/search - Search users with pagination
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

    // Only admin and manager can search users
    if (user.role !== "admin" && user.role !== "manager") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");

    if (!query || query.trim().length === 0) {
      return NextResponse.json({
        users: [],
        totalUsers: 0,
        totalPages: 0,
        currentPage: 1,
      });
    }

    // Build search filter
    const searchFilter: any = {
      $or: [
        { name: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
      ],
    };

    // If manager, only show team members
    if (user.role === "manager") {
      // Get projects managed by this user
      const { Project } = await import("@/models/Project");
      const managedProjects = await Project.find({ managerId: user._id });

      // Get team member IDs from managed projects
      const teamMemberIds = new Set<string>();
      managedProjects.forEach((project) => {
        if (Array.isArray(project.teamMembers)) {
          project.teamMembers.forEach((member: any) => {
            if (typeof member === "string") {
              teamMemberIds.add(member);
            } else if (member && typeof member === "object" && member._id) {
              teamMemberIds.add(member._id.toString());
            }
          });
        }
      });

      // Include the manager themselves
      teamMemberIds.add((user._id as any).toString());

      // Add team filter to search
      searchFilter._id = { $in: Array.from(teamMemberIds) };
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const totalUsers = await User.countDocuments(searchFilter);

    // Get paginated results
    const users = await User.find(searchFilter, "name email role")
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit);

    // Calculate total pages
    const totalPages = Math.ceil(totalUsers / limit);

    return NextResponse.json({
      users,
      totalUsers,
      totalPages,
      currentPage: page,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    });
  } catch (error) {
    console.error("Error searching users:", error);
    return NextResponse.json(
      { error: "Failed to search users" },
      { status: 500 }
    );
  }
}
