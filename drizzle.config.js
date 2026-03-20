import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

// Lệnh này ép Drizzle phải đọc link Database từ file .env.local của bạn
dotenv.config({ path: ".env.local" });

export default defineConfig({
  dialect: "postgresql",
  schema: "./configs/schema.js",
  dbCredentials: {
    url: process.env.NEXT_PUBLIC_DATABASE_URL,
  },
});
