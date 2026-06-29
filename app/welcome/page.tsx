"use client";

/**
 * Welcome Page
 *
 * This page is the authenticated user's dashboard/landing page.
 * It replaces the previous localStorage-based user display with
 * real API calls to /api/auth/me.
 *
 * On page load:
 * 1. A GET request is sent to /api/auth/me (JWT cookie is sent automatically)
 * 2. The server verifies the JWT and returns the user's data
 * 3. The user's name and email are displayed
 * 4. If the token is invalid/expired, the user is redirected to /login
 *
 * The logout button:
 * 1. Calls POST /api/auth/logout to clear the JWT cookie
 * 2. Redirects the user to /login
 *
 * Note: The middleware.ts file provides an additional layer of protection
 * by redirecting unauthenticated users before this page even loads.
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Type definition for the user data from the API
interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export default function WelcomePage() {
  const router = useRouter();

  // ── State ───────────────────────────────────────────────────
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // ── Fetch Current User on Mount ─────────────────────────────

  useEffect(() => {
    const fetchUser = async () => {
      try {
        // Request the current user's data from the API
        // The JWT cookie is automatically included in the request
        const response = await fetch("/api/auth/me");

        if (!response.ok) {
          // Not authenticated or token expired - redirect to login
          router.push("/login");
          return;
        }

        const data = await response.json();
        setUser(data.user);
      } catch (_fetchError) {
        // Network error - redirect to login
        router.push("/login");
      } finally {
        setIsLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  // ── Logout Handler ──────────────────────────────────────────

  const handleLogout = async () => {
    setIsLoggingOut(true);

    try {
      // Call the logout API to clear the JWT cookie
      await fetch("/api/auth/logout", {
        method: "POST",
      });

      // Redirect to login page
      router.push("/login");
    } catch (_fetchError) {
      // Even if the request fails, redirect to login
      router.push("/login");
    }
  };

  // ── Loading State ───────────────────────────────────────────

  if (isLoading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{
          background:
            "linear-gradient(135deg, #0a0a1a 0%, #1a0a2e 50%, #0a0a1a 100%)",
        }}
      >
        <div className="glass-card text-center">
          <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full mx-auto" />
          <p className="text-white/50 mt-4 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  // ── Render (only when user data is available) ────────────────

  if (!user) return null;

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      style={{
        background:
          "linear-gradient(135deg, #0a0a1a 0%, #1a0a2e 50%, #0a0a1a 100%)",
      }}
    >
      <div className="relative z-10 text-center max-w-lg mx-auto fade-in">
        <div className="glass-card glow-pulse">
          <div className="mb-6 fade-in-delay-1">
            <span className="text-6xl mb-4 block">🎉</span>
            <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-purple-400 via-violet-400 to-purple-300 bg-clip-text text-transparent mb-3">
              Welcome to My Website!
            </h1>
          </div>

          <div className="fade-in-delay-2">
            <p className="text-white/60 text-lg mb-2">
              Hello,{" "}
              <span className="text-white font-semibold">{user.name}</span>!
            </p>
            <p className="text-white/40 text-sm mb-1">
              {user.email}
            </p>
            <p className="text-white/40 text-sm mb-8">
              You have successfully logged in.
            </p>
          </div>

          <div className="fade-in-delay-3">
            <button
              onClick={handleLogout}
              className="btn-secondary"
              disabled={isLoggingOut}
            >
              {isLoggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </div>

        <div className="absolute -top-20 -left-20 w-40 h-40 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-violet-600/10 rounded-full blur-3xl pointer-events-none" />
      </div>
    </div>
  );
}
