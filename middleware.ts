/**
 * Next.js Middleware
 *
 * This middleware runs on every matched request before the route handler.
 * It protects the /welcome route by checking for the presence of a JWT token cookie.
 *
 * IMPORTANT: This runs in Edge Runtime, which does NOT support Node.js APIs
 * like jsonwebtoken. We only check if the cookie EXISTS here.
 * The actual JWT signature verification happens in /api/auth/me (Node.js runtime).
 *
 * How it works:
 * 1. For requests to /welcome, it reads the "token" cookie
 * 2. If the token exists, the request proceeds to the page
 * 3. The page then calls /api/auth/me which verifies the JWT properly
 * 4. If the token is missing, the user is redirected to /login
 */

import { NextRequest, NextResponse } from "next/server";

export function middleware(request: NextRequest) {
  // Only run the auth check for the /welcome route
  if (request.nextUrl.pathname.startsWith("/welcome")) {
    // Get the JWT token from the cookies
    const token = request.cookies.get("token")?.value;

    // If no token exists, redirect to login
    if (!token) {
      return NextResponse.redirect(new URL("/login", request.url));
    }

    // Token cookie exists — let the request through.
    // The welcome page will call /api/auth/me which verifies the JWT properly.
    return NextResponse.next();
  }

  // For all other routes, allow the request to proceed
  return NextResponse.next();
}

/**
 * Middleware matcher configuration.
 */
export const config = {
  matcher: ["/welcome/:path*"],
};
