/**
 * JWT Helper Utilities
 *
 * This module provides helper functions for creating and verifying
 * JSON Web Tokens (JWT). It uses the jsonwebtoken library and reads
 * the secret key from environment variables.
 *
 * These functions are used by the API routes (login, me) to manage
 * authentication tokens stored in HTTP-only cookies.
 */

import jwt, { SignOptions } from "jsonwebtoken";
import { NextRequest } from "next/server";

// Read the JWT secret from environment variables
const JWT_SECRET = process.env.JWT_SECRET;

// Read the expiration time (defaults to 7 days)
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

/**
 * Interface representing the payload of our JWT.
 * Contains the user's ID and email.
 */
export interface JwtPayload {
  userId: string;
  email: string;
}

/**
 * Generates a signed JWT for the given user.
 *
 * @param payload - The data to embed in the token (userId and email)
 * @returns A signed JWT string
 * @throws Error if JWT_SECRET is not defined
 */
export function generateToken(payload: JwtPayload): string {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET environment variable is not defined");
  }

  // Sign the token with the secret and set expiration
  // Using Record<string, unknown> to satisfy strict type checking
  const options: Record<string, unknown> = {
    expiresIn: JWT_EXPIRES_IN,
  };
  return jwt.sign(payload, JWT_SECRET, options as SignOptions);
}

/**
 * Verifies a JWT and returns the decoded payload.
 *
 * @param token - The JWT string to verify
 * @returns The decoded JwtPayload if valid
 * @throws Error if the token is invalid or expired
 */
export function verifyToken(token: string): JwtPayload {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET environment variable is not defined");
  }

  // Verify and decode the token. Throws if invalid/expired.
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}

/**
 * Extracts the JWT from the request cookies.
 *
 * Looks for a cookie named "token" in the incoming request.
 *
 * @param request - The Next.js request object
 * @returns The JWT string, or null if not found
 */
export function getTokenFromRequest(request: NextRequest): string | null {
  return request.cookies.get("token")?.value || null;
}
