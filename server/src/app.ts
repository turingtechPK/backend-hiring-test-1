/**
 * app.ts — Express application factory
 *
 * Creates and configures the Express app without starting the HTTP server
 * (that happens in index.ts). Responsibilities:
 *
 *   • Body parsers  — urlencoded for Twilio webhook POSTs, JSON for REST calls
 *   • CORS          — allows the React dev server (port 5173) during development;
 *                     restrict CORS_ORIGIN in production
 *   • Swagger UI    — interactive API docs served at GET /api-docs
 *   • Health check  — GET /health returns { status: 'ok' } for load balancers
 *   • Route wiring  — /api/ivr/* → ivr.routes (TwiML/XML responses)
 *                     /api/calls  → calls.routes (JSON responses)
 *
 * Keeping app creation separate from server startup makes the app easy to
 * import in tests without binding to a port.
 */
import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { buildSwaggerSpec } from './config/swagger';
import ivrRouter   from './routes/ivr.routes';
import callsRouter from './routes/calls.routes';

const app = express();

// ─── Body parsers ─────────────────────────────────────────────────────────────
// Twilio sends webhook payloads as application/x-www-form-urlencoded
app.use(express.urlencoded({ extended: false }));
// Our own REST API and health checks exchange JSON
app.use(express.json());

// ─── CORS ─────────────────────────────────────────────────────────────────────
// Allow the React dev server (port 5173) to hit the API during development.
// In production, restrict this to your deployed frontend domain.
app.use(cors({ origin: process.env.CORS_ORIGIN ?? '*' }));

// ─── Swagger UI ───────────────────────────────────────────────────────────────
// Served at /api-docs — useful for manual testing and stakeholder demos.
// The raw JSON spec is also exposed at /api-docs/swagger.json so the UI
// can fetch and render it (swagger-ui-express needs this explicit route).
const swaggerSpec = buildSwaggerSpec();
app.get('/api-docs/swagger.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  swaggerOptions: { url: '/api-docs/swagger.json' },
}));

// ─── Health check ─────────────────────────────────────────────────────────────
// Load balancers and ngrok probes hit this to confirm the process is alive
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// ─── Feature routers ──────────────────────────────────────────────────────────
app.use('/api/ivr',   ivrRouter);   // Twilio webhook endpoints (returns XML)
app.use('/api/calls', callsRouter); // REST dashboard endpoints  (returns JSON)

export default app;
