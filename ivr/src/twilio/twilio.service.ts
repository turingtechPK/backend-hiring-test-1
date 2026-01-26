import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CallsService } from '@/calls/calls.service';
import { TwimlService } from '@/twilio/twiml.service';
import {
  TwilioVoiceWebhookDto,
  TwilioGatherWebhookDto,
  TwilioRecordingWebhookDto,
  TwilioStatusCallbackDto,
} from '@/twilio/dto/twilio-webhook.dto';

@Injectable()
export class TwilioService {
  private readonly logger = new Logger(TwilioService.name);

  constructor(
    private configService: ConfigService,
    private callsService: CallsService,
    private twimlService: TwimlService,
  ) {}

  getAccountSid(): string {
    return this.configService.get<string>('TWILIO_ACCOUNT_SID') || '';
  }

  getTwilioPhoneNumber(): string {
    return this.configService.get<string>('TWILIO_PHONE_NUMBER') || '';
  }

  getPersonalForwardNumber(): string {
    return this.configService.get<string>('PERSONAL_FORWARD_NUMBER') || '';
  }

  // Handle initial inbound call - create call record and return IVR menu

  async handleIncomingCall(body: TwilioVoiceWebhookDto): Promise<string> {
    this.logger.log(`Processing incoming call: ${body.CallSid} from ${body.From}`);

    // Create initial Call record
    await this.callsService.createCall({
      callSid: body.CallSid,
      from: body.From,
      to: body.To,
      direction: body.Direction || 'inbound',
      status: 'ringing',
      meta: body as any,
    });

    return this.twimlService.generateGatherTwiml();
  }

  //Handle digit input from caller (1=forward, 2=voicemail)
 
  async handleGatherInput(body: TwilioGatherWebhookDto): Promise<string> {
    const digits = body.Digits;
    this.logger.log(`Processing gather input: ${body.CallSid} pressed ${digits || 'nothing'}`);

    // Update call record with digits pressed
    await this.callsService.updateCallByCallSid(body.CallSid, {
      digitsPressed: digits,
      status: 'in-progress',
    });

    // Forward to agent
    if (digits === '1') {
      const personalNumber = this.getPersonalForwardNumber();
      
      await this.callsService.updateCallByCallSid(body.CallSid, {
        forwardedTo: personalNumber,
      });

      this.logger.log(`Forwarding call ${body.CallSid} to ${personalNumber}`);
      return this.twimlService.generateForwardTwiml();
    }

    // Record voicemail
    if (digits === '2') {
      await this.callsService.updateCallByCallSid(body.CallSid, {
        status: 'voicemail',
      });

      this.logger.log(`Recording voicemail for call ${body.CallSid}`);
      return this.twimlService.generateRecordTwiml();
    }

    // Invalid input
    this.logger.warn(`Invalid digit pressed: ${digits}`);
    return this.twimlService.generateInvalidInputTwiml();
  }

  // Handle recording completion - save recording URL to database

  async handleRecordingComplete(body: TwilioRecordingWebhookDto): Promise<string> {
    this.logger.log(`Processing recording for call ${body.CallSid}`);
    this.logger.log(`Recording data: URL=${body.RecordingUrl}, SID=${body.RecordingSid}, Duration=${body.RecordingDuration}`);

    if (body.RecordingUrl || body.RecordingSid) {
      await this.callsService.updateCallByCallSid(body.CallSid, {
        recordingUrl: body.RecordingUrl,
        recordingSid: body.RecordingSid,
        duration: body.RecordingDuration ? parseInt(body.RecordingDuration, 10) : undefined,
        status: 'completed',
      });
    }

    return this.twimlService.generateThankYouTwiml();
  }

  //Handle call status updates from Twilio
 
  async handleStatusUpdate(body: TwilioStatusCallbackDto): Promise<string> {
    this.logger.log(`Processing status update: ${body.CallSid} - ${body.CallStatus}`);

    const updateData: {
      status: string;
      duration?: number;
      recordingUrl?: string;
      recordingSid?: string;
    } = {
      status: body.CallStatus,
    };

    if (body.CallDuration) {
      updateData.duration = parseInt(body.CallDuration, 10);
    }

    if (body.RecordingUrl) {
      updateData.recordingUrl = body.RecordingUrl;
    }

    if (body.RecordingSid) {
      updateData.recordingSid = body.RecordingSid;
    }

    await this.callsService.updateCallByCallSid(body.CallSid, updateData);

    return '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';
  }
}
