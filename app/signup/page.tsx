"use client";

/**
 * Signup Page
 *
 * This page handles new user registration. It replaces the previous
 * localStorage-based mock authentication with real API calls.
 *
 * On form submission:
 * 1. Client-side validation runs first
 * 2. A POST request is sent to /api/auth/signup
 * 3. The server validates, hashes the password, creates the user, and sets a JWT cookie
 * 4. On success, the user is redirected to /welcome
 * 5. On error, the server's error message is displayed
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignUpPage() {
  const router = useRouter();

  // ── State ───────────────────────────────────────────────────
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // ── Client-side Validation ──────────────────────────────────

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!form.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }

    if (!form.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      newErrors.email = "Please enter a valid email";
    }

    if (!form.password) {
      newErrors.password = "Password is required";
    } else if (form.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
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
      // Send signup request to the API
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.fullName,
          email: form.email,
          password: form.password,
          confirmPassword: form.confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Server returned an error
        setServerError(data.error || "Something went wrong. Please try again.");
        return;
      }

      // Signup successful - redirect to welcome page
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
          <h1 className="text-2xl font-bold text-white mb-2">Create Account</h1>
          <p className="text-white/50 text-sm">Sign up to get started</p>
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
              Full Name
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="John Doe"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
            {errors.fullName && <p className="error-text">{errors.fullName}</p>}
          </div>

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
              placeholder="At least 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            {errors.password && <p className="error-text">{errors.password}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-white/70 mb-1.5">
              Confirm Password
            </label>
            <input
              type="password"
              className="input-field"
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              onChange={(e) =>
                setForm({ ...form, confirmPassword: e.target.value })
              }
            />
            {errors.confirmPassword && (
              <p className="error-text">{errors.confirmPassword}</p>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={isLoading}
          >
            {isLoading ? "Creating Account..." : "Sign Up"}
          </button>
        </form>

        <p className="text-center mt-6 link-text fade-in-delay-3">
          Already have an account?{" "}
          <Link href="/login" className="link-accent">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
