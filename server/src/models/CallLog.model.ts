/**
 * models/CallLog.model.ts — The single MongoDB collection for this system
 *
 * Every inbound call gets exactly one document in the `calls` collection.
 * The document is created the moment Twilio hits /api/ivr/welcome (status:
 * 'ringing') and is progressively updated by subsequent webhooks:
 *
 *   /api/ivr/menu              → sets menuSelection ('1', '2', or 'timeout')
 *   /api/ivr/recording-complete→ sets voicemailUrl + voicemailDuration
 *   /api/ivr/status-callback   → sets final status + total duration
 *
 * The `twilioCallSid` field is the join key: Twilio includes it in every
 * webhook POST, so the server can always find the right document to update
 * using `findOneAndUpdate({ twilioCallSid: CallSid }, { ... })`.
 *
 * Exports:
 *   CallStatus        — union type of all valid Twilio status strings
 *   ICallLog          — plain TypeScript interface (used for type-checking)
 *   CallLogDocument   — ICallLog merged with Mongoose Document (used in queries)
 *   CallLog           — the compiled Mongoose model (used to create/query docs)
 */
import { Schema, model, Document } from 'mongoose';

// ─── Status values mirroring the full Twilio call lifecycle ───────────────────
export type CallStatus =
  | 'queued'
  | 'ringing'
  | 'in-progress'
  | 'completed'
  | 'failed'
  | 'busy'
  | 'no-answer'
  | 'canceled';

// ─── TypeScript shape used throughout the application ─────────────────────────
export interface ICallLog {
  twilioCallSid: string;   // Twilio's unique identifier for the call leg (CA...)
  fromNumber: string;      // E.164 caller number  e.g. +12025550143
  toNumber: string;        // E.164 Twilio number  e.g. +18885550199
  direction: 'inbound';    // We only ever handle inbound; locked as literal
  status: CallStatus;
  duration: number;        // Total seconds on the wire (filled by status-callback)
  menuSelection: string | null;   // '1', '2', or 'timeout' — null until caller acts
  voicemailUrl: string | null;    // Twilio Recording URL (.mp3) — null until left
  voicemailDuration: number | null; // Recording length in seconds
  errorMessage: string | null;    // Populated on Twilio error events
  createdAt: Date;
  updatedAt: Date;
}

// Mongoose document type merges our interface with Document helpers (_id, save…)
export type CallLogDocument = ICallLog & Document;

// ─── Schema definition ────────────────────────────────────────────────────────
const CallLogSchema = new Schema<CallLogDocument>(
  {
    twilioCallSid: {
      type: String,
      required: true,
      unique: true, // Twilio guarantees uniqueness; enforce at DB level too
      index: true,  // Fast lookups on every webhook update
    },
    fromNumber: { type: String, required: true },
    toNumber:   { type: String, required: true },

    direction: {
      type: String,
      enum: ['inbound'],
      default: 'inbound',
    },

    status: {
      type: String,
      // Full enum from Twilio's call state machine
      enum: ['queued', 'ringing', 'in-progress', 'completed', 'failed', 'busy', 'no-answer', 'canceled'],
      default: 'ringing', // The moment we receive /welcome the call is already ringing
    },

    duration:         { type: Number, default: 0 },

    // Nullable fields — deliberately set to null so the frontend can check truthiness
    menuSelection:    { type: String, default: null },
    voicemailUrl:     { type: String, default: null },
    voicemailDuration:{ type: Number, default: null },
    errorMessage:     { type: String, default: null },
  },
  {
    timestamps: true, // Adds createdAt + updatedAt automatically
    collection: 'calls', // Explicit collection name — no surprises from pluralisation
  }
);

export const CallLog = model<CallLogDocument>('CallLog', CallLogSchema);
