import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Mặc định cho phép vào trang chủ, nhưng khóa các trang hệ thống bên trong
const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/flashcards(.*)",
  "/practice(.*)",
]);

export default clerkMiddleware((auth, req) => {
  if (isProtectedRoute(req)) {
    auth().protect();
  }
});

export const config = {
  matcher: [
    // Bỏ qua các file tĩnh (hình ảnh, css) của Next.js
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Luôn chạy middleware cho các API route
    "/(api|trpc)(.*)",
  ],
};
