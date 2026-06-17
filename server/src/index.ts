/**
 * index.ts — Server entry point
 *
 * Boots the application in the correct order:
 *   1. Loads environment variables from .env via dotenv
 *   2. Opens the MongoDB connection (connectDB)
 *   3. Only then starts the HTTP listener so no webhook can arrive before the
 *      database is ready to accept writes
 *
 * Run with:  npm run dev   (ts-node, watches for changes)
 *            npm start     (compiled JS from dist/)
 */
import 'dotenv/config'; // Load .env before anything else touches process.env
import app from './app';
import { connectDB } from './config/db';

const PORT = parseInt(process.env.PORT ?? '3000', 10);

// ─── Bootstrap ────────────────────────────────────────────────────────────────
// Connect to MongoDB first; only start accepting HTTP traffic once the DB is
// ready so we never process a Twilio webhook that can't be persisted.
(async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`[Server] Listening on http://localhost:${PORT}`);
      console.log(`[Server] Swagger UI → http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    console.error('[Server] Startup failed:', err);
    process.exit(1); // Non-zero exit so Docker / PM2 know to restart
  }
})();
