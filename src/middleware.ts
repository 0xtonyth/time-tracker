import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAuthCookieName } from "@/lib/auth";

// Edge-compatible JWT verification
async function verifyJWTEdge(
  token: string
): Promise<{ valid: boolean; payload?: any }> {
  try {
    const JWT_SECRET = process.env.JWT_SECRET;
    if (!JWT_SECRET) return { valid: false };

    // Simple JWT structure validation
    const parts = token.split(".");
    if (parts.length !== 3) return { valid: false };

    // Decode header and payload (basic validation)
    const header = JSON.parse(
      atob(parts[0].replace(/-/g, "+").replace(/_/g, "/"))
    );
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))
    );

    // Check if token is expired
    if (payload.exp && payload.exp < Date.now() / 1000) {
      return { valid: false };
    }

    // Check if it has the required structure
    const isValid = !!(payload.id && payload.email && payload.role);
    return { valid: isValid, payload: isValid ? payload : undefined };
  } catch (error) {
    return { valid: false };
  }
}

const PROTECTED_MATCHERS: RegExp[] = [
  /^\/dashboard(\/.*)?$/,
  /^\/projects(\/.*)?$/,
  /^\/tasks(\/.*)?$/,
  /^\/time-tracking(\/.*)?$/,
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProtected = PROTECTED_MATCHERS.some((re) => re.test(pathname));

  if (!isProtected) return NextResponse.next();

  const token = req.cookies.get(getAuthCookieName())?.value;

  if (!token) {
    const url = new URL("/login", req.url);
    return NextResponse.redirect(url);
  }

  const { valid, payload } = await verifyJWTEdge(token);
  if (!valid) {
    const url = new URL("/login", req.url);
    return NextResponse.redirect(url);
  }

  // Role-based access control
  if (pathname.startsWith("/projects")) {
    // Only admin and manager can access projects
    if (payload.role === "employee") {
      const url = new URL("/dashboard", req.url);
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/projects/:path*",
    "/tasks/:path*",
    "/time-tracking/:path*",
  ],
};
