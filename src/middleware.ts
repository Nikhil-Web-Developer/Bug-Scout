import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher(["/review(.*)", "/history(.*)", "/settings(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("redirect_url", request.url);
    await auth.protect({}, { unauthenticatedUrl: signInUrl.toString() });
  }
});

export const config = {
  matcher: ["/(.*)", "/api/(.*)"],
};
