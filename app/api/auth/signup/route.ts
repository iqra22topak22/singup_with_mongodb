/**
 * Signup API Route
 *
 * POST /api/auth/signup
 *
 * This route handles new user registration. It:
 * 1. Validates the incoming request body (name, email, password, confirmPassword)
 * 2. Checks if the email is already registered in the database
 * 3. Hashes the password using bcryptjs (handled by the User model pre-save hook)
 * 4. Creates a new user document in MongoDB
 * 5. Generates a JWT and stores it in an HTTP-only cookie
 * 6. Returns the created user's info (without the password)
 *
 * The password is never returned in the response for security.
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
    const { name, email, password, confirmPassword } = body;

    // ── Validation ──────────────────────────────────────────────

    // Check that all required fields are present
    if (!name || !email || !password || !confirmPassword) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    // Validate name is not empty after trimming
    if (!name.trim()) {
      return NextResponse.json(
        { error: "Name cannot be empty" },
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

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long" },
        { status: 400 }
      );
    }

    // Validate password confirmation matches
    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "Passwords do not match" },
        { status: 400 }
      );
    }

    // ── Database Operations ─────────────────────────────────────

    // Connect to MongoDB
    await connectToDatabase();

    // Check if a user with this email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    // Create the new user (password hashing is handled by the pre-save hook)
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
    });

    console.log("User created successfully:", {
      id: user._id,
      name: user.name,
      email: user.email,
    });

    // ── Generate JWT ────────────────────────────────────────────

    // Create a token with the user's ID and email
    const token = generateToken({
      userId: user._id.toString(),
      email: user.email,
    });

    // ── Set HTTP-only Cookie ────────────────────────────────────

    // Create the response with user data
    const response = NextResponse.json(
      {
        message: "Account created successfully",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      },
      { status: 201 }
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
    // Handle Mongoose validation errors
    if (
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error as Record<string, unknown>).name === "ValidationError"
    ) {
      const validationError = error as unknown as {
        errors: Record<string, { message: string }>;
      };
      const messages = Object.values(validationError.errors).map(
        (err) => err.message
      );
      return NextResponse.json(
        { error: messages.join(", ") },
        { status: 400 }
      );
    }

    // Handle duplicate key error (race condition)
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as Record<string, unknown>).code === 11000
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    // Log unexpected errors for debugging
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Internal server error. Please try again later." },
      { status: 500 }
    );
  }
}
