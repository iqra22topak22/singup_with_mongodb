"use client";

/**
 * Login Page
 *
 * This page handles user authentication. It replaces the previous
 * localStorage-based mock authentication with real API calls.
 *
 * On form submission:
 * 1. Client-side validation runs first
 * 2. A POST request is sent to /api/auth/login
 * 3. The server verifies the credentials and sets a JWT cookie
 * 4. On success, the user is redirected to /welcome
 * 5. On error, the server's error message is displayed
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  // ── State ───────────────────────────────────────────────────
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // ── Client-side Validation ──────────────────────────────────

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!form.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!form.password) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ── Form Submission ─────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    // Run client-side validation first
    if (!validate()) return;

    setIsLoading(true);

    try {
      // Send login request to the API
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Server returned an error
        setServerError(data.error || "Login failed. Please try again.");
        return;
      }

      // Login successful - redirect to welcome page
      // The JWT cookie is set automatically by the API response
      router.push("/welcome");
    } catch (_fetchError) {
      // Network error or other unexpected error
      setServerError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // ── Render ──────────────────────────────────────────────────

  return (
    <div className="auth-page">
      <div className="glass-card fade-in">
        <div className="text-center mb-8 fade-in-delay-1">
          <h1 className="text-2xl font-bold text-white mb-2">Welcome Back</h1>
          <p className="text-white/50 text-sm">Login to your account</p>
        </div>

        {/* Server-side error message */}
        {serverError && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm text-center">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 fade-in-delay-2">
          <div>
            <label className="block text-sm font-medium text-white/70 mb-1.5">
              Email
            </label>
            <input
              type="email"
              className="input-field"
              placeholder="john@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            {errors.email && <p className="error-text">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-white/70 mb-1.5">
              Password
            </label>
            <input
              type="password"
              className="input-field"
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            {errors.password && <p className="error-text">{errors.password}</p>}
          </div>

          <div className="text-right">
            <Link
              href="/forgot-password"
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={isLoading}
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="text-center mt-6 link-text fade-in-delay-3">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="link-accent">
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
}
