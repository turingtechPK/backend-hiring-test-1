/**
 * routes/calls.routes.ts — REST API for the React dashboard
 *
 * Exposes call log data as JSON for consumption by the frontend (or any HTTP
 * client). Unlike the IVR routes, these are called by humans / browsers, not
 * by Twilio.
 *
 *   GET /api/calls?page=1&limit=50
 *     Returns a paginated, newest-first list of all call records.
 *     Response shape: { data: CallLog[], total: number, page: number, limit: number }
 *
 * The @openapi JSDoc block above the route handler is read by swagger-jsdoc
 * (configured in config/swagger.ts) and rendered at GET /api-docs.
 */
import { Router, Request, Response } from 'express';
import { CallLog } from '../models/CallLog.model';

const router = Router();

/**
 * @openapi
 * /api/calls:
 *   get:
 *     summary: Retrieve all call logs
 *     description: >
 *       Returns an ordered list of all call records captured by the IVR system,
 *       newest first. Supports cursor-based pagination via `page` and `limit`.
 *     tags:
 *       - Calls
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number (1-indexed)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Maximum records to return per page
 *     responses:
 *       200:
 *         description: Paginated array of call log records
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/CallLog'
 *                 total:
 *                   type: integer
 *                   description: Total matching records in the collection
 *                 page:
 *                   type: integer
 *                 limit:
 *                   type: integer
 *       500:
 *         description: Internal server error
 */
router.get('/', async (req: Request, res: Response) => {
  // Parse and clamp pagination params — untrusted query strings need defaults
  const page  = Math.max(1, parseInt((req.query.page  as string) ?? '1',  10));
  const limit = Math.min(100, Math.max(1, parseInt((req.query.limit as string) ?? '50', 10)));
  const skip  = (page - 1) * limit;

  // Run count + data fetch in parallel so we don't wait twice
  const [total, data] = await Promise.all([
    CallLog.countDocuments(),
    CallLog.find()
      .sort({ createdAt: -1 }) // Most recent calls appear first in the dashboard
      .skip(skip)
      .limit(limit)
      .lean(),               // .lean() returns plain objects — faster, no Mongoose overhead
  ]);

  res.json({ data, total, page, limit });
});

export default router;
