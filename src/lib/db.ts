import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "";

if (!MONGODB_URI) {
  // Intentionally do not throw at import time to keep Next.js happy in edge cases
  // Errors will be surfaced when a DB action is attempted
  // eslint-disable-next-line no-console
  console.warn("MONGODB_URI is not set. Database operations will fail.");
}

let cachedConnection: typeof mongoose | null = null;

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }

  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI environment variable is required");
  }

  // Avoid creating multiple connections in dev due to hot-reload
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(MONGODB_URI, {
      // options are inferred in mongoose >= 6
    });
  }

  cachedConnection = mongoose;
  return mongoose;
}


