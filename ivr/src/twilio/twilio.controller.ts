import {
  Controller,
  Post,
  Body,
  Logger,
  Header,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { TwilioService } from '@/twilio/twilio.service';
import { TwilioSignatureGuard } from '@/twilio/guards/twilio-signature.guard';
import {
  TwilioVoiceWebhookDto,
  TwilioGatherWebhookDto,
  TwilioRecordingWebhookDto,
  TwilioStatusCallbackDto,
} from '@/twilio/dto/twilio-webhook.dto';


// Controller handling Twilio webhook callbacks. All endpoints return TwiML (XML) responses to Twilio

@Controller('twilio')
@ApiTags('Twilio Webhooks')
@UseGuards(TwilioSignatureGuard)
export class TwilioController {
  private readonly logger = new Logger(TwilioController.name);

  constructor(private readonly twilioService: TwilioService) {}

  @Post('voice')
  @Header('Content-Type', 'text/xml')
  @ApiOperation({ summary: 'Initial inbound call webhook from Twilio' })
  @ApiResponse({ status: 200, description: 'Returns TwiML with Gather menu' })
  async handleVoice(@Body() body: TwilioVoiceWebhookDto): Promise<string> {
    this.logger.log(`Incoming call: ${body.CallSid} from ${body.From}`);
    return this.twilioService.handleIncomingCall(body);
  }

  @Post('gather')
  @Header('Content-Type', 'text/xml')
  @ApiOperation({ summary: 'Handles caller digit input (1=forward, 2=voicemail)' })
  @ApiResponse({ status: 200, description: 'Returns TwiML with Dial or Record' })
  async handleGather(@Body() body: TwilioGatherWebhookDto): Promise<string> {
    this.logger.log(`Gather input: ${body.CallSid} pressed ${body.Digits || 'nothing'}`);
    return this.twilioService.handleGatherInput(body);
  }

  @Post('recording')
  @Header('Content-Type', 'text/xml')
  @ApiOperation({ summary: 'Receives recording URL after voicemail/call recording completes' })
  @ApiResponse({ status: 200, description: 'Returns acknowledgment TwiML' })
  async handleRecording(@Body() body: TwilioRecordingWebhookDto): Promise<string> {
    this.logger.log(`Recording received for call: ${body.CallSid}`);
    return this.twilioService.handleRecordingComplete(body);
  }

  @Post('status')
  @Header('Content-Type', 'text/xml')
  @ApiOperation({ summary: 'Receives call status updates (completed, failed, etc.)' })
  @ApiResponse({ status: 200, description: 'Acknowledges status update' })
  async handleStatus(@Body() body: TwilioStatusCallbackDto): Promise<string> {
    this.logger.log(`Status update: ${body.CallSid} - ${body.CallStatus}`);
    return this.twilioService.handleStatusUpdate(body);
  }
}
