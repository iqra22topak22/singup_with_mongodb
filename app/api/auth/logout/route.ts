/**
 * Logout API Route
 *
 * POST /api/auth/logout
 *
 * This route handles user logout by clearing the authentication
 * cookie (JWT token) from the browser.
 *
 * The cookie is cleared by setting it with:
 * - maxAge: 0 (immediately expires)
 * - The same path, httpOnly, secure, and sameSite settings
 *   used when the cookie was originally set
 *
 * This ensures the cookie is properly removed regardless of
 * how it was originally configured.
 */

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    // Create a response
    const response = NextResponse.json(
      { message: "Logged out successfully" },
      { status: 200 }
    );

    // Clear the token cookie by setting it to expire immediately
    response.cookies.set("token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,         // Immediately expires the cookie
      path: "/",         // Must match the path used when setting the cookie
    });

    return response;
  } catch (error: unknown) {
    console.error("Logout error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
