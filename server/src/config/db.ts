/**
 * config/db.ts — MongoDB connection helper
 *
 * Exports a single function `connectDB()` that opens a Mongoose connection to
 * the URI in MONGO_URI. Called once at startup; Mongoose internally manages a
 * connection pool, so every model query reuses this connection automatically.
 *
 * Throws immediately if MONGO_URI is missing — the app should not start without
 * a database because every Twilio webhook would fail to persist.
 */
import mongoose from 'mongoose';

/**
 * Establishes a connection to MongoDB.
 * Called once at server startup — Mongoose manages connection pooling internally.
 */
export async function connectDB(): Promise<void> {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    // Hard stop: the app cannot function without a database
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  await mongoose.connect(uri);
  console.log(`[DB] MongoDB connected: ${mongoose.connection.host}`);
}
