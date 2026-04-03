import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

// ✅ Thử cả 2 biến môi trường
const connectionString =
  process.env.DATABASE_URL || process.env.NEXT_PUBLIC_DATABASE_CONNECTION;

if (!connectionString) {
  console.error("❌ Database connection string not found!");
  console.error(
    "Available env vars:",
    Object.keys(process.env).filter((k) => k.includes("DATABASE"))
  );
  throw new Error("DATABASE_URL or NEXT_PUBLIC_DATABASE_CONNECTION is not set");
}

console.log("✅ Database connection string loaded");
console.log("📍 Connection length:", connectionString.length);

const sql = neon(connectionString);
export const db = drizzle(sql, { schema });
