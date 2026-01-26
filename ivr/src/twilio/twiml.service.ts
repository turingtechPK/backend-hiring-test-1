import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';


@Injectable()
export class TwimlService 
{
  constructor(private configService: ConfigService) {}

  //Generate TwiML for initial call with gather menu

  generateGatherTwiml(): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
    <Response>
    <Gather action="/twilio/gather" method="POST" numDigits="1" timeout="5">
        <Say>Hello. Thank you for calling Turing Tech. To be connected to an agent Press 1 .
        To leave a voicemail Press 2.</Say>
    </Gather>
    <Say>We didn't receive any input. Goodbye.</Say>
    <Hangup/>
    </Response>`;
  }

  //Generate TwiML for forwarding call to agent (digit 1)

  generateForwardTwiml(): string {
    const personalNumber = this.configService.get<string>('PERSONAL_FORWARD_NUMBER');
    
    return `<?xml version="1.0" encoding="UTF-8"?>
    <Response>
    <Say>Please wait while we connect you to our representative.</Say>
    <Dial record="record-from-answer" recordingStatusCallback="/twilio/recording">
        <Number>${personalNumber}</Number>
    </Dial>
    </Response>`;
    }

  //Generate TwiML for recording voicemail (digit 2)

  generateRecordTwiml(): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
    <Response>
    <Say>Please leave your message after the beep. To stop the recording press the pound key.</Say>
    <Record action="/twilio/recording" method="POST" maxLength="120" finishOnKey="#" playBeep="true"/>
    </Response>`;
    }

  //Generate TwiML for invalid input

  generateInvalidInputTwiml(): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
    <Response>
    <Say>Sorry but we have received an invalid input. Kindly dial again</Say>
    <Hangup/>
    </Response>`;
  }

  //Generate TwiML for thanking caller after recording
   
  generateThankYouTwiml(): string {
    return `<?xml version="1.0" encoding="UTF-8"?>
    <Response>
    <Say>Thank you. Your message has been recorded. Goodbye.</Say>
    <Hangup/>
    </Response>`;
  }
}
