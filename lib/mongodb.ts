/**
 * MongoDB Connection Utility
 *
 * This module handles the MongoDB connection using Mongoose.
 * It implements a cached connection pattern to prevent multiple
 * connections during hot-reloads in development (Next.js dev server).
 *
 * In production, it creates a new connection on each cold start.
 * In development, it reuses the existing connection cached in globalThis.
 */

import mongoose from "mongoose";

// Use the environment variable for the MongoDB URI
const MONGODB_URI = process.env.MONGODB_URI;

// Throw an error if the URI is not defined
if (!MONGODB_URI) {
  throw new Error(
    "Please define the MONGODB_URI environment variable in .env.local"
  );
}

/**
 * Cached connection interface.
 * Stores the Mongoose connection and promise to avoid redundant connections.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Extend the NodeJS global type to include our cached connection
declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

// Use the environment variable for the MongoDB URI
const cached: MongooseCache = global.mongooseCache ?? { conn: null, promise: null };

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/**
 * Connects to MongoDB using Mongoose.
 *
 * Returns a cached connection if one exists, otherwise establishes
 * a new connection and caches it for subsequent calls.
 *
 * @returns {Promise<typeof mongoose>} The Mongoose instance
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  // If we already have a cached connection, return it immediately
  if (cached.conn) {
    return cached.conn;
  }

  // If a connection attempt is already in progress, wait for it
  if (!cached.promise) {
    const opts = {
      // Buffer commands prevents Mongoose from buffering operations
      // until the connection is established
      bufferCommands: false,
    };

    // Start the connection attempt and cache the promise
    cached.promise = mongoose.connect(MONGODB_URI!, opts);
  }

  try {
    // Wait for the connection to be established
    cached.conn = await cached.promise;
  } catch (e) {
    // If connection fails, reset the cache so we can retry
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}
