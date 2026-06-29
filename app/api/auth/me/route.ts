/**
 * Get Current User API Route
 *
 * GET /api/auth/me
 *
 * This route returns the currently authenticated user's information.
 * It works by:
 * 1. Reading the JWT from the HTTP-only cookie
 * 2. Verifying the JWT signature and expiration
 * 3. Looking up the user in MongoDB using the ID from the token
 * 4. Returning the user's profile data (without the password)
 *
 * This is used by the frontend to:
 * - Check if the user is authenticated on page load
 * - Display the user's name on the welcome page
 * - Maintain session state across page refreshes
 */

import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { verifyToken, getTokenFromRequest } from "@/lib/jwt";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    // ── Extract Token ───────────────────────────────────────────

    // Get the JWT from the request cookies
    const token = getTokenFromRequest(request);

    // If no token is found, the user is not authenticated
    if (!token) {
      return NextResponse.json(
        { error: "Not authenticated. Please log in." },
        { status: 401 }
      );
    }

    // ── Verify Token ────────────────────────────────────────────

    // Verify the JWT signature and expiration
    // This throws an error if the token is invalid or expired
    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (_tokenError) {
      // Token is invalid or expired
      return NextResponse.json(
        { error: "Invalid or expired token. Please log in again." },
        { status: 401 }
      );
    }

    // ── Fetch User ──────────────────────────────────────────────

    // Connect to MongoDB
    await connectToDatabase();

    // Find the user by ID from the decoded token
    const user = await User.findById(decoded.userId).select("-password");

    // If the user no longer exists (was deleted), return error
    if (!user) {
      return NextResponse.json(
        { error: "User not found. Please log in again." },
        { status: 401 }
      );
    }

    // ── Return User Data ────────────────────────────────────────

    return NextResponse.json(
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          createdAt: user.createdAt,
        },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Auth check error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
