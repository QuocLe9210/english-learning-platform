import { Inngest } from "inngest";

export const inngest = new Inngest({
  id: "learn-english-ai",
  name: "Learn English AI",

  // ✅ FIXED: Sử dụng event key từ env
  eventKey: process.env.INNGEST_EVENT_KEY,

  // ✅ FIXED: baseURL cho Docker environment
  // - Trong Docker: http://inngest:8288
  // - Local dev: http://localhost:8288
  // - Production: để null để auto-detect
  baseURL: process.env.INNGEST_BASE_URL || null,
});
