import { Injectable } from '@nestjs/common';
import VoiceResponse from 'twilio/lib/twiml/VoiceResponse';
@Injectable()
export class IvrService {
    // Builds initial IVR menu
    buildWelcomeMenu(): string {
        const twiml = new VoiceResponse();
        const gather = twiml.gather({
            numDigits: 1,
            action: '/ivr/menu',
            method: 'POST',
        });
        gather.say(
            'Welcome to Turing Tech. Press 1 to talk to our team. Press 2 to leave a voicemail.'
        );
        return twiml.toString();
    }

    // Forward call to a phone number
    buildForwardCall(forwardTo: string): string {
        const twiml = new VoiceResponse();
        twiml.say('Please wait while we connect your call.');
        twiml.dial(forwardTo);
        return twiml.toString();
    }

    // Ask caller to leave voicemail
    buildVoicemail(): string {
        const twiml = new VoiceResponse();
        twiml.say('Please leave a message after the beep.');
        twiml.record({
            maxLength: 60,
            action: '/ivr/voicemail',
        });
        return twiml.toString();
    }

    // Invalid option
    buildInvalidOption(): string {
        const twiml = new VoiceResponse();
        twiml.say('Invalid option. Goodbye.');
        twiml.hangup();
        return twiml.toString();
    }

    // Simple goodbye
    buildGoodbye(): string {
        const twiml = new VoiceResponse();
        twiml.say('Thank you. Goodbye.');
        twiml.hangup();
        return twiml.toString();
    }
}
