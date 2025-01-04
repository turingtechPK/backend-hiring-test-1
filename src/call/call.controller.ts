// import { Controller } from '@nestjs/common';

// @Controller('call')
// export class CallController {}



import { Controller, Post, Body, Get, Res } from '@nestjs/common';
import { TwilioService } from '../twilio/twilio.service';
import { CallService } from './call.service';
import { Response } from 'express';

@Controller('calls')
export class CallController {
  constructor(
    private readonly twilioService: TwilioService,
    private readonly callService: CallService,
  ) {}

  @Post('forward')
  async forwardCall(@Body() body: { to: string; from: string }, @Res() res: Response): Promise<void> {
    const twiml = await this.twilioService.forwardCall(body.to, body.from);
    res.set('Content-Type', 'text/xml');
    res.send(twiml);

    await this.callService.logCall({
      from: body.from,
      to: body.to,
      status: 'forwarded',
    });
  }

  @Post('voicemail')
  async recordVoicemail(@Res() res: Response): Promise<void> {
    const twiml = await this.twilioService.recordVoicemail();
    res.set('Content-Type', 'text/xml');
    res.send(twiml);
  }

  @Get()
  async getAllCalls(): Promise<any> {
    return this.callService.getAllCalls();
  }
}
