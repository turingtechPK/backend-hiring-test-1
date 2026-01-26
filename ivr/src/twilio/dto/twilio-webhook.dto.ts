import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// Twilio Voice Webhook Schema
export const TwilioVoiceWebhookSchema = z.object({
  CallSid: z.string(),
  AccountSid: z.string(),
  From: z.string(),
  To: z.string(),
  CallStatus: z.string().optional(),
  Direction: z.string().optional(),
  Caller: z.string().optional(),
  Called: z.string().optional(),
});

// Twilio Gather Webhook Schema (includes Digits)
export const TwilioGatherWebhookSchema = TwilioVoiceWebhookSchema.extend({
  Digits: z.string().optional(),
});

// Twilio Recording Webhook Schema
export const TwilioRecordingWebhookSchema = z.object({
  CallSid: z.string(),
  RecordingSid: z.string().optional(),
  RecordingUrl: z.string().optional(),
  RecordingStatus: z.string().optional(),
  RecordingDuration: z.string().optional(),
  RecordingChannels: z.string().optional(),
  RecordingSource: z.string().optional(),
  AccountSid: z.string().optional(),
}).passthrough();

// Twilio Status Callback Schema
export const TwilioStatusCallbackSchema = z.object({
  CallSid: z.string(),
  CallStatus: z.string(),
  CallDuration: z.string().optional(),
  RecordingUrl: z.string().optional(),
  RecordingSid: z.string().optional(),
  RecordingDuration: z.string().optional(),
  Timestamp: z.string().optional(),
});

// DTOs
export class TwilioVoiceWebhookDto extends createZodDto(TwilioVoiceWebhookSchema) {}
export class TwilioGatherWebhookDto extends createZodDto(TwilioGatherWebhookSchema) {}
export class TwilioRecordingWebhookDto extends createZodDto(TwilioRecordingWebhookSchema) {}
export class TwilioStatusCallbackDto extends createZodDto(TwilioStatusCallbackSchema) {}
