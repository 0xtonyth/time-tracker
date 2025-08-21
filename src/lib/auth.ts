import { sign, verify, JwtPayload, SignOptions } from "jsonwebtoken";

export type JwtUserPayload = {
  id: string;
  email: string;
  role: "admin" | "manager" | "employee";
};

const JWT_SECRET = process.env.JWT_SECRET || "";

if (!JWT_SECRET) {
  // eslint-disable-next-line no-console
  console.warn("JWT_SECRET is not set. Authentication will not be secure.");
}

export function signAuthToken(payload: JwtUserPayload, expiresInSeconds: number = 60 * 60 * 8): string {
  if (!JWT_SECRET) throw new Error("JWT_SECRET is required");
  const options: SignOptions = { expiresIn: expiresInSeconds };
  return sign(payload, JWT_SECRET, options);
}

export function verifyAuthToken(token: string): JwtUserPayload {
  if (!JWT_SECRET) throw new Error("JWT_SECRET is required");
  return verify(token, JWT_SECRET) as JwtUserPayload;
}

export function getAuthCookieName(): string {
  return "token";
}


