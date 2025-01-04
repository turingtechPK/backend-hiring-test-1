import { Injectable } from '@nestjs/common';
import * as twilio from 'twilio';

@Injectable()
export class TwilioService {
  private readonly client: twilio.Twilio;

  constructor() {
    this.client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }

  createTwimlResponse(): twilio.twiml.VoiceResponse {
    return new twilio.twiml.VoiceResponse();
  }

  async forwardCall(to: string, from: string): Promise<void> {
    const twiml = this.createTwimlResponse();
    twiml.dial(to);
    return twiml.toString();
  }

  async recordVoicemail(): Promise<string> {
    const twiml = this.createTwimlResponse();
    twiml.say('Please leave a message after the beep.');
    twiml.record({ maxLength: 30, playBeep: true });
    return twiml.toString();
  }
}
