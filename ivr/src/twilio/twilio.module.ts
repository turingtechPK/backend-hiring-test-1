import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TwilioController } from '@/twilio/twilio.controller';
import { TwilioService } from '@/twilio/twilio.service';
import { TwimlService } from '@/twilio/twiml.service';
import { CallsModule } from '@/calls/calls.module';

@Module({
  imports: [ConfigModule, CallsModule],
  controllers: [TwilioController],
  providers: [TwilioService, TwimlService],
  exports: [TwilioService],
})
export class TwilioModule {}
