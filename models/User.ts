/**
 * User Model (Mongoose Schema)
 *
 * This module defines the User schema and model for MongoDB.
 * It handles:
 * - Storing user data (name, email, password)
 * - Automatically hashing passwords before saving
 * - Comparing passwords during login verification
 * - Enforcing unique email constraints
 *
 * The password hashing uses bcryptjs with a salt rounds of 12,
 * which provides a good balance between security and performance.
 */

import mongoose, { Schema, Document, Model } from "mongoose";
import bcrypt from "bcryptjs";

/**
 * Interface defining the shape of a User document.
 * Extends Mongoose's Document for type-safe queries.
 */
export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

/**
 * Mongoose schema definition for the User collection.
 *
 * Fields:
 * - name: The user's full name (required, trimmed)
 * - email: The user's email address (required, unique, lowercase, trimmed)
 * - password: The hashed password (required, min 6 chars)
 * - timestamps: Automatically adds createdAt and updatedAt fields
 */
const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email address",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Pre-save middleware (hook) that runs before saving a user document.
 *
 * If the password field has been modified (new user or password change),
 * it hashes the password using bcrypt before storing it in the database.
 * The salt rounds value of 12 provides strong security.
 *
 * In Mongoose v9, async pre-save hooks throw errors instead of calling next().
 */
UserSchema.pre("save", async function () {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified("password")) return;

  // Generate a salt with 12 rounds and hash the password
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Instance method to compare a candidate password with the stored hash.
 *
 * Used during login to verify that the provided password matches
 * the one stored in the database.
 *
 * @param candidatePassword - The password to compare (plain text)
 * @returns True if passwords match, false otherwise
 */
UserSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Create and export the User model.
 *
 * We check if the model already exists to prevent errors during
 * hot-reloads in development (Next.js dev server recreates modules).
 *
 * In production, a new model is created on each cold start.
 */
const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
