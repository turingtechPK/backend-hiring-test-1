/**
 * routes/ivr.routes.ts — Twilio webhook handlers
 *
 * These four endpoints are NOT called by humans. Twilio calls them
 * automatically during a live phone call and expects an XML response
 * (TwiML) that tells it what to do next with the call.
 *
 * All responses use Content-Type: application/xml. Any other type causes
 * Twilio to return a 400 and the caller hears silence.
 *
 * Endpoint summary:
 *
 *   POST /api/ivr/welcome
 *     Called the instant a call arrives. Creates the DB record, returns a
 *     <Gather> that plays the menu and waits up to 10 s for a keypress.
 *
 *   POST /api/ivr/menu
 *     Called after the caller presses a digit (or Gather times out).
 *     Digits='1' → <Dial> to FORWARD_TARGET_PHONE_NUMBER
 *     Digits='2' → <Record> to capture a voicemail
 *     anything else → <Redirect> back to /welcome for another attempt
 *
 *   POST /api/ivr/recording-complete
 *     Called by Twilio when the caller stops recording (presses # or hits
 *     the 2-minute maxLength). Saves RecordingUrl + RecordingDuration to DB,
 *     then returns a thank-you message and <Hangup/>.
 *
 *   POST /api/ivr/status-callback
 *     Called asynchronously at every call state change (ringing, answered,
 *     completed, busy, no-answer, failed). Saves the final status and total
 *     duration to DB. Returns an empty <Response/> — Twilio just needs a 200.
 */
import { Router, Request, Response } from 'express';
import twilio from 'twilio';
import { CallLog } from '../models/CallLog.model';

const router = Router();

// ─── Helper: send TwiML XML back to Twilio ────────────────────────────────────
// Twilio requires Content-Type application/xml — any other type causes a 400 on
// their end and the caller hears nothing useful.
function sendTwiml(res: Response, twiml: twilio.twiml.VoiceResponse): void {
  res.set('Content-Type', 'application/xml');
  res.send(twiml.toString());
}

/**
 * @openapi
 * /api/ivr/welcome:
 *   post:
 *     summary: Inbound call entry point (Twilio webhook)
 *     description: >
 *       Called by Twilio the instant an inbound call arrives on the company number.
 *       Creates a new call log record in MongoDB, then returns a TwiML `<Gather>`
 *       that reads the IVR menu to the caller and waits up to 10 seconds for a
 *       DTMF keypress. If no digit is received, the fallback `<Say>` + `<Hangup/>`
 *       fires automatically.
 *     tags:
 *       - IVR Webhooks
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required: [CallSid, From, To]
 *             properties:
 *               CallSid: { type: string, example: CA_DEMO_001, description: "Twilio's unique call identifier" }
 *               From:    { type: string, example: "+12025550143", description: "Caller's E.164 phone number" }
 *               To:      { type: string, example: "+18885550199", description: "Your Twilio number that was dialled" }
 *     responses:
 *       200:
 *         description: TwiML XML instructing Twilio to play the menu and gather a digit
 *         content:
 *           application/xml:
 *             example: |
 *               <?xml version="1.0" encoding="UTF-8"?>
 *               <Response>
 *                 <Gather numDigits="1" action="/api/ivr/menu" method="POST" timeout="10">
 *                   <Say voice="Polly.Joanna">Thank you for calling...</Say>
 *                 </Gather>
 *                 <Say voice="Polly.Joanna">We did not detect an entry. Goodbye.</Say>
 *                 <Hangup/>
 *               </Response>
 */
// ─── POST /api/ivr/welcome ────────────────────────────────────────────────────
// Entry point: Twilio hits this the instant an inbound call lands on our number.
// We create the DB record first, then return a <Gather> that reads the menu.
router.post('/welcome', async (req: Request, res: Response) => {
  const { CallSid, From, To } = req.body as {
    CallSid: string;
    From: string;
    To: string;
  };

  // ── Persist the initial call record immediately so every subsequent webhook
  //    update has a document to upsert against
  await CallLog.create({
    twilioCallSid: CallSid,
    fromNumber:    From,
    toNumber:      To,
    status:        'ringing',
  });

  console.log(`[IVR] Welcome — new call ${CallSid} from ${From}`);

  // ── Build TwiML response ──────────────────────────────────────────────────
  const twiml = new twilio.twiml.VoiceResponse();

  // <Gather> collects exactly one DTMF digit, waits 10 s, then POSTs to /menu
  const gather = twiml.gather({
    numDigits: 1,
    action:    '/api/ivr/menu',
    method:    'POST',
    timeout:   10,
  });

  gather.say(
    { voice: 'Polly.Joanna', language: 'en-US' },
    'Thank you for calling our corporate office. ' +
    'To forward this call to a staff member, press 1. ' +
    'To record a direct voicemail for our team, press 2.'
  );

  // Fallback spoken after <Gather> times out with no input
  twiml.say({ voice: 'Polly.Joanna', language: 'en-US' }, 'We did not detect an entry. Goodbye.');
  twiml.hangup();

  sendTwiml(res, twiml);
});

/**
 * @openapi
 * /api/ivr/menu:
 *   post:
 *     summary: Process caller's menu digit (Twilio webhook)
 *     description: >
 *       Called by Twilio after the `<Gather>` in /welcome captures a DTMF digit.
 *       Branches on the `Digits` field:
 *       - `"1"` → updates DB, returns `<Dial>` to forward the call to `FORWARD_TARGET_PHONE_NUMBER`
 *       - `"2"` → updates DB, returns `<Record>` to capture a voicemail
 *       - anything else → returns `<Redirect>` back to /welcome for another attempt
 *     tags:
 *       - IVR Webhooks
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required: [CallSid, Digits]
 *             properties:
 *               CallSid: { type: string, example: CA_DEMO_001 }
 *               Digits:  { type: string, example: "1", description: "DTMF digit pressed by caller (1, 2, or empty on timeout)" }
 *     responses:
 *       200:
 *         description: TwiML XML — either Dial, Record, or Redirect depending on digit
 *         content:
 *           application/xml:
 *             example: |
 *               <?xml version="1.0" encoding="UTF-8"?>
 *               <Response>
 *                 <Say>Connecting your call...</Say>
 *                 <Dial statusCallback="/api/ivr/status-callback">+12345678901</Dial>
 *               </Response>
 */
// ─── POST /api/ivr/menu ───────────────────────────────────────────────────────
// Called by Twilio after the caller presses a digit (or <Gather> times out).
// We update menuSelection, then return routing instructions.
router.post('/menu', async (req: Request, res: Response) => {
  const { CallSid, Digits } = req.body as { CallSid: string; Digits: string };

  console.log(`[IVR] Menu — call ${CallSid} pressed '${Digits}'`);

  const twiml = new twilio.twiml.VoiceResponse();

  if (Digits === '1') {
    // ── Option 1: Forward the call ──────────────────────────────────────────
    const forwardTo = process.env.FORWARD_TARGET_PHONE_NUMBER;
    if (!forwardTo) {
      // Misconfiguration guard — tell the caller gracefully, log loudly
      console.error('[IVR] FORWARD_TARGET_PHONE_NUMBER is not set!');
      twiml.say('A configuration error occurred. Please try again later.');
      twiml.hangup();
      sendTwiml(res, twiml);
      return;
    }

    // Record the digit choice before we respond so the DB is always up-to-date
    await CallLog.findOneAndUpdate(
      { twilioCallSid: CallSid },
      { menuSelection: '1' }
    );

    twiml.say(
      { voice: 'Polly.Joanna', language: 'en-US' },
      'Connecting your call to our service team. Please hold.'
    );

    // <Dial statusCallback> gives us async lifecycle events (answered, completed…)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dial = twiml.dial({
      statusCallback:       '/api/ivr/status-callback',
      statusCallbackMethod: 'POST',
      // statusCallbackEvent is valid at runtime but missing from @types/twilio DialAttributes
      ...(({ statusCallbackEvent: 'initiated ringing answered completed' }) as any),
    } as any);
    dial.number(forwardTo);

  } else if (Digits === '2') {
    // ── Option 2: Record a voicemail ────────────────────────────────────────
    await CallLog.findOneAndUpdate(
      { twilioCallSid: CallSid },
      { menuSelection: '2' }
    );

    twiml.say(
      { voice: 'Polly.Joanna', language: 'en-US' },
      'Please leave your message after the tone. Press the pound key when you have finished recording.'
    );

    // <Record> stores audio on Twilio, then POSTs recording metadata to /recording-complete
    twiml.record({
      action:      '/api/ivr/recording-complete',
      method:      'POST',
      maxLength:   120, // 2-minute cap
      finishOnKey: '#',
      playBeep:    true,
    });

  } else {
    // ── Invalid / no digit — redirect back to welcome so the caller gets
    //    another chance rather than a silent dead line
    await CallLog.findOneAndUpdate(
      { twilioCallSid: CallSid },
      { menuSelection: 'timeout' }
    );

    twiml.say(
      { voice: 'Polly.Joanna', language: 'en-US' },
      'Invalid option selected.'
    );
    // <Redirect> re-runs the welcome handler inside the same call leg
    twiml.redirect({ method: 'POST' }, '/api/ivr/welcome');
  }

  sendTwiml(res, twiml);
});

/**
 * @openapi
 * /api/ivr/recording-complete:
 *   post:
 *     summary: Voicemail recording finished (Twilio webhook)
 *     description: >
 *       Fired by Twilio when the caller presses `#` or the 2-minute `maxLength`
 *       is reached during a `<Record>` session. Saves the recording URL and
 *       duration to the call log, then returns a confirmation message and `<Hangup/>`.
 *     tags:
 *       - IVR Webhooks
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required: [CallSid, RecordingUrl, RecordingDuration]
 *             properties:
 *               CallSid:           { type: string, example: CA_DEMO_002 }
 *               RecordingUrl:      { type: string, example: "https://api.twilio.com/.../Recordings/RE123.mp3" }
 *               RecordingDuration: { type: string, example: "18", description: "Length of the recording in seconds (sent as string by Twilio)" }
 *     responses:
 *       200:
 *         description: TwiML XML — plays thank-you message then hangs up
 *         content:
 *           application/xml:
 *             example: |
 *               <?xml version="1.0" encoding="UTF-8"?>
 *               <Response>
 *                 <Say>Your voicemail has been recorded successfully. Thank you.</Say>
 *                 <Hangup/>
 *               </Response>
 */
// ─── POST /api/ivr/recording-complete ────────────────────────────────────────
// Fired by Twilio when the caller hangs up or presses # after leaving a voicemail.
// RecordingUrl points to the .mp3 stored on Twilio's servers.
router.post('/recording-complete', async (req: Request, res: Response) => {
  const { CallSid, RecordingUrl, RecordingDuration } = req.body as {
    CallSid: string;
    RecordingUrl: string;
    RecordingDuration: string; // Twilio sends this as a string
  };

  console.log(`[IVR] Recording complete — call ${CallSid}, duration ${RecordingDuration}s`);

  // Persist the recording metadata; caller can now be thanked and hung up on
  await CallLog.findOneAndUpdate(
    { twilioCallSid: CallSid },
    {
      voicemailUrl:      RecordingUrl,
      voicemailDuration: parseInt(RecordingDuration, 10),
      status:            'completed',
    }
  );

  const twiml = new twilio.twiml.VoiceResponse();
  twiml.say(
    { voice: 'Polly.Joanna', language: 'en-US' },
    'Your voicemail has been recorded successfully. Thank you.'
  );
  twiml.hangup();

  sendTwiml(res, twiml);
});

/**
 * @openapi
 * /api/ivr/status-callback:
 *   post:
 *     summary: Call lifecycle state update (Twilio webhook)
 *     description: >
 *       Fired asynchronously by Twilio at every call state transition: initiated,
 *       ringing, answered, completed, busy, no-answer, failed, canceled.
 *       Updates `status` and `duration` on the call log. Returns an empty
 *       `<Response/>` — Twilio just needs a 200 OK with valid XML to confirm receipt.
 *     tags:
 *       - IVR Webhooks
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             required: [CallSid, CallStatus]
 *             properties:
 *               CallSid:      { type: string, example: CA_DEMO_001 }
 *               CallStatus:   { type: string, example: "completed", description: "One of: queued, ringing, in-progress, completed, failed, busy, no-answer, canceled" }
 *               CallDuration: { type: string, example: "47", description: "Total call duration in seconds (sent as string by Twilio)" }
 *     responses:
 *       200:
 *         description: Empty TwiML acknowledgement
 *         content:
 *           application/xml:
 *             example: |
 *               <?xml version="1.0" encoding="UTF-8"?>
 *               <Response/>
 */
// ─── POST /api/ivr/status-callback ───────────────────────────────────────────
// Async lifecycle hook — Twilio posts here on every state transition.
// We only care about the final update (completed/busy/failed/no-answer) to
// capture total duration. Intermediate events (initiated, ringing) are ignored.
router.post('/status-callback', async (req: Request, res: Response) => {
  const { CallSid, CallStatus, CallDuration } = req.body as {
    CallSid: string;
    CallStatus: string;
    CallDuration: string; // Twilio sends as a string
  };

  console.log(`[IVR] Status callback — call ${CallSid} → ${CallStatus} (${CallDuration ?? 0}s)`);

  await CallLog.findOneAndUpdate(
    { twilioCallSid: CallSid },
    {
      status:   CallStatus,
      duration: parseInt(CallDuration ?? '0', 10),
    }
  );

  // Twilio expects a 200 OK with a valid XML body — an empty <Response/> suffices
  const twiml = new twilio.twiml.VoiceResponse();
  sendTwiml(res, twiml);
});

export default router;
