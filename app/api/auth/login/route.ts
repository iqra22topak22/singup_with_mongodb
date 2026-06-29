/**
 * Login API Route
 *
 * POST /api/auth/login
 *
 * This route handles user authentication. It:
 * 1. Validates the incoming request body (email, password)
 * 2. Finds the user by email in MongoDB
 * 3. Compares the provided password with the stored hash
 * 4. Generates a JWT on successful authentication
 * 5. Stores the JWT in a secure HTTP-only cookie
 * 6. Returns the user's information (without the password)
 *
 * The password comparison uses bcryptjs which safely handles
 * the salt extraction and comparison internally.
 */

import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import { generateToken } from "@/lib/jwt";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    // Parse the JSON body from the request
    const body = await request.json();
    const { email, password } = body;

    // ── Validation ──────────────────────────────────────────────

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address" },
        { status: 400 }
      );
    }

    // ── Database Operations ─────────────────────────────────────

    // Connect to MongoDB
    await connectToDatabase();

    // Find the user by email
    // We explicitly select the password field since it's excluded by default
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    // If no user found, return a generic error message
    // (Don't reveal whether the email exists for security)
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // ── Password Verification ───────────────────────────────────

    // Compare the provided password with the stored hash
    // This uses bcrypt's safe comparison (timing-attack resistant)
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // ── Generate JWT ────────────────────────────────────────────

    // Create a token with the user's ID and email
    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
    });

    // ── Set HTTP-only Cookie ────────────────────────────────────

    // Create the response with user data (password excluded by select)
    const response = NextResponse.json(
      {
        message: "Login successful",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      },
      { status: 200 }
    );

    // Set the JWT as an HTTP-only, secure cookie
    response.cookies.set("token", token, {
      httpOnly: true,    // Cannot be accessed by JavaScript
      secure: process.env.NODE_ENV === "production", // HTTPS only in production
      sameSite: "lax",   // CSRF protection
      maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
      path: "/",         // Available across all routes
    });

    return response;
  } catch (error: unknown) {
    // Log unexpected errors for debugging
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again later." },
      { status: 500 }
    );
  }
}
