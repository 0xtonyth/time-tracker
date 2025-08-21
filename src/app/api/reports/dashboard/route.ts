import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { TimeEntry } from "@/models/TimeEntry";
import { Task } from "@/models/Task";
import { Project } from "@/models/Project";
import { verifyAuthToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET /api/reports/dashboard - Get dashboard summary data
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
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const targetUserId = searchParams.get("userId");

    // Helper function to get all team member IDs for a manager
    // This includes team members from all projects managed by the manager
    const getTeamUserIds = async (managerId: string) => {
      const projects = await Project.find({ managerId });
      const teamMemberIds = new Set<string>();

      projects.forEach((project) => {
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

      teamMemberIds.add(managerId); // Include manager themselves
      return Array.from(teamMemberIds);
    };

    // Set date range for filtering - default to last 7 days if no dates provided
    const now = new Date();
    const start = startDate
      ? new Date(startDate + "T00:00:00.000Z") // Add time to make it start of day
      : new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const end = endDate
      ? new Date(endDate + "T23:59:59.999Z") // Add time to make it end of day
      : now;

    // Build date filter for time entries
    const dateFilter = {
      startTime: {
        $gte: start,
        $lte: end,
      },
    };

    // Determine user filter based on role and target user selection
    let userIdFilter: any;

    if (user.role === "admin" || user.role === "manager") {
      if (targetUserId) {
        // Specific user selected - show only that user's data
        userIdFilter = targetUserId;
      } else {
        if (user.role === "admin") {
          userIdFilter = { $exists: true }; // Admin sees all users
        } else {
          // Manager sees only their team members
          const teamUserIds = await getTeamUserIds(user.id);
          userIdFilter = { $in: teamUserIds };
        }
      }
    } else {
      // Employees can only see their own data
      userIdFilter = user.id;
    }

    // Apply user filter to final query
    const finalFilter: any = { ...dateFilter };

    if (user.role === "admin" && !targetUserId) {
      // Admin viewing all users - no user filter needed
    } else {
      finalFilter.userId = userIdFilter;
    }

    // Fetch time entries based on filters
    const timeEntries = await TimeEntry.find(finalFilter).sort({
      startTime: -1,
    });

    // Extract unique task and project IDs for additional context data
    const taskIds = Array.from(new Set(timeEntries.map((te) => te.taskId)));
    const projectIds = Array.from(
      new Set(timeEntries.map((te) => te.projectId))
    );

    const tasks = await Task.find({ _id: { $in: taskIds } });
    const projects = await Project.find({ _id: { $in: projectIds } });

    let totalMinutes = 0;
    let validEntryCount = 0;

    timeEntries.forEach((te) => {
      try {
        let startTime: Date;
        if (te.startTime instanceof Date) {
          startTime = te.startTime;
        } else {
          startTime = new Date(te.startTime);
          if (isNaN(startTime.getTime())) {
            console.warn(
              `Invalid startTime for time entry ${te._id}: ${te.startTime}`
            );
            return;
          }
        }

        let durationInMinutes = te.duration;
        if (te.duration < 1 && te.duration > 0) {
          durationInMinutes = te.duration * 60;
          console.log(
            `Converting duration from hours to minutes: ${te.duration}h -> ${durationInMinutes}m`
          );
        }

        totalMinutes += durationInMinutes;
        validEntryCount++;

        console.log(
          `Time entry ${te._id}: duration=${te.duration}, converted=${durationInMinutes}, totalMinutes=${totalMinutes}`
        );
      } catch (error) {
        console.warn(`Error processing time entry ${te._id}:`, error);
        return;
      }
    });

    const totalHours = totalMinutes / 60;

    const dailyBreakdown: Record<string, number> = {};
    timeEntries.forEach((te) => {
      try {
        let startTime: Date;
        if (te.startTime instanceof Date) {
          startTime = te.startTime;
        } else {
          startTime = new Date(te.startTime);
          if (isNaN(startTime.getTime())) {
            return;
          }
        }

        let durationInMinutes = te.duration;
        if (te.duration < 1 && te.duration > 0) {
          durationInMinutes = te.duration * 60;
        }

        const date = startTime.toISOString().split("T")[0];
        dailyBreakdown[date] = (dailyBreakdown[date] || 0) + durationInMinutes;
      } catch (error) {
        return;
      }
    });

    const projectBreakdown: Record<string, number> = {};
    timeEntries.forEach((te) => {
      const project = projects.find(
        (p) => (p._id as any).toString() === te.projectId
      );
      if (project) {
        let durationInMinutes = te.duration;
        if (te.duration < 1 && te.duration > 0) {
          durationInMinutes = te.duration * 60;
        }

        projectBreakdown[project.name] =
          (projectBreakdown[project.name] || 0) + durationInMinutes;
      }
    });

    const taskBreakdown: Record<string, number> = {};
    timeEntries.forEach((te) => {
      const task = tasks.find((t) => (t._id as any).toString() === te.taskId);
      if (task) {
        let durationInMinutes = te.duration;
        if (te.duration < 1 && te.duration > 0) {
          durationInMinutes = te.duration * 60;
        }

        taskBreakdown[task.title] =
          (taskBreakdown[task.title] || 0) + durationInMinutes;
      }
    });

    const activeTimerUserId = targetUserId || user.id;
    const activeTimer = await TimeEntry.findOne({
      userId: activeTimerUserId,
      isActive: true,
    });

    let targetUserInfo = null;
    if (targetUserId && (user.role === "admin" || user.role === "manager")) {
      const targetUser = await User.findById(targetUserId, "name email role");
      if (targetUser) {
        targetUserInfo = {
          id: targetUser._id,
          name: targetUser.name,
          email: targetUser.email,
          role: targetUser.role,
        };
      }
    }

    const daysDiff = Math.max(
      1,
      (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
    );

    let averagePerDay = totalMinutes / daysDiff;

    if (averagePerDay < 0.1 && daysDiff > 30) {
      averagePerDay = totalMinutes;
    }

    averagePerDay = Math.round(averagePerDay * 100) / 100;

    console.log("Dashboard calculation debug:", {
      totalMinutes,
      totalHours,
      daysDiff,
      averagePerDay,
      start: start.toISOString(),
      end: end.toISOString(),
    });

    const dashboardData = {
      period: {
        start: start.toISOString(),
        end: end.toISOString(),
      },
      summary: {
        totalMinutes,
        totalHours: Math.round(totalHours * 100) / 100,
        totalEntries: validEntryCount,
        averagePerDay,
      },
      breakdowns: {
        daily: dailyBreakdown,
        projects: projectBreakdown,
        tasks: taskBreakdown,
      },
      activeTimer: activeTimer
        ? {
            id: activeTimer._id,
            taskId: activeTimer.taskId,
            projectId: activeTimer.projectId,
            startTime: activeTimer.startTime,
            duration: activeTimer.duration,
          }
        : null,
      targetUser: targetUserInfo,
    };

    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
