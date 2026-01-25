import { Router } from 'express';
import { handleIncomingCall, handleGather, handleVoicemail, handleCallStatus } from '../controllers/webhook.controller';
import { getCallLogs } from '../controllers/activity.controller';
import { validateTwilioRequest } from '../middleware/twilioAuth';

const router = Router();

/**
 * @swagger
 * /webhooks/voice:
 *   post:
 *     summary: Handle incoming voice call
 *     description: TwiML endpoint for new calls. Returns IVR menu.
 *     responses:
 *       200:
 *         description: TwiML XML response
 */
//twilio webhooks
router.post('/webhooks/voice', validateTwilioRequest, handleIncomingCall);

/**
 * @swagger
 * /webhooks/gather:
 *   post:
 *     summary: Handle IVR input
 *     description: Processes user keypress (1 or 2).
 *     responses:
 *       200:
 *         description: TwiML XML response
 */
router.post('/webhooks/gather', handleGather);

/**
 * @swagger
 * /webhooks/voicemail:
 *   post:
 *     summary: Handle voicemail recording
 *     description: Callback for recording completion.
 *     responses:
 *       200:
 *         description: TwiML XML response
 */
router.post('/webhooks/voicemail', handleVoicemail);

/**
 * @swagger
 * /webhooks/status:
 *   post:
 *     summary: Handle call status update
 *     description: Callback for call status changes.
 *     responses:
 *       200:
 *         description: OK
 */
router.post('/webhooks/status', handleCallStatus);

/**
 * @swagger
 * /api/activity:
 *   get:
 *     summary: Get call activity
 *     description: Retrieve list of past calls.
 *     responses:
 *       200:
 *         description: List of calls
 */
router.get('/api/activity', getCallLogs);

export default router;
