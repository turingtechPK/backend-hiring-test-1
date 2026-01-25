import { Request, Response } from 'express';
import twilio from 'twilio';
import Call from '../models/Call';

const VoiceResponse = twilio.twiml.VoiceResponse;

export const handleIncomingCall = async (req: Request, res: Response) => {
    console.log('--------------------------------------------------');
    console.log('INCOMING CALL WEBHOOK RECEIVED');
    console.log('Body:', JSON.stringify(req.body, null, 2));

    const twiml = new VoiceResponse();
    const gather = twiml.gather({
        numDigits: 1,
        action: '/webhooks/gather',
        method: 'POST',
        timeout: 10,
    });

    gather.say('Welcome!. Press 1 to speak with an agent, or press 2 to leave a voicemail.');

    //if no input redirect to the same webhook
    twiml.redirect('/webhooks/voice');

    res.type('text/xml');
    res.send(twiml.toString());

    //add info to db
    const { CallSid, From, To, Direction, CallStatus } = req.body;

    if (CallSid) {
        try {
            await Call.upsert({
                sid: CallSid,
                from: From,
                to: To,
                direction: Direction || 'inbound',
                status: CallStatus || 'initiated',
            });
            console.log(`Call record created/updated for SID: ${CallSid}`);
        } catch (err) {
            console.error('Error creating initial call record:', err);
        }
    }
};

export const handleGather = async (req: Request, res: Response) => {
    const { Digits, CallSid } = req.body;
    const twiml = new VoiceResponse();

    if (Digits === '1') {
        //Forwarding call to the number
        twiml.say('Connecting you to an agent.');

        // Add action to catch when the dialed call ends
        twiml.dial({
            action: '/webhooks/status',
            method: 'POST'
        }, process.env.TWILIO_FORWARD_NUMBER || '');


        await Call.update({ actionTaken: 'forward' }, { where: { sid: CallSid } }); //adding info to db

    } else if (Digits === '2') {
        //for recording voicemail
        twiml.say('Please leave a message after the beep.');
        twiml.record({
            action: '/webhooks/voicemail',
            method: 'POST',
            maxLength: 20,
            playBeep: true,
        });

        //adding info to db
        await Call.update({ actionTaken: 'voicemail' }, { where: { sid: CallSid } });

    } else {
        //invalid input
        twiml.say('Sorry, I don\'t understand that choice.');
        twiml.redirect('/webhooks/voice');
    }

    res.type('text/xml');
    res.send(twiml.toString());
};

export const handleVoicemail = async (req: Request, res: Response) => {
    const { RecordingUrl, CallSid } = req.body;

    try {
        if (CallSid && RecordingUrl) {
            await Call.update({
                recordingUrl: RecordingUrl,
                status: 'completed'
            }, { where: { sid: CallSid } });
        }
    } catch (err) {
        console.error('Error updating recording URL:', err);
    }

    const twiml = new VoiceResponse();
    twiml.hangup();

    res.type('text/xml');
    res.send(twiml.toString());
};

export const handleCallStatus = async (req: Request, res: Response) => {
    const { CallSid, CallStatus, CallDuration } = req.body;

    try {
        if (CallSid) {
            const updateData: any = { status: CallStatus };
            if (CallDuration) {
                updateData.duration = parseInt(CallDuration);
            }
            await Call.update(updateData, { where: { sid: CallSid } });
        }
    } catch (err) {
        console.error('Error processing call status:', err);
    }

    res.sendStatus(200);
};
