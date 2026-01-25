import { Request, Response, NextFunction } from 'express';
import twilio from 'twilio';

export const validateTwilioRequest = (req: Request, res: Response, next: NextFunction) => {
    const twilioSignature = req.header('X-Twilio-Signature');

    //block it if no signature
    if (!twilioSignature) {
        console.warn('Blocked request missing X-Twilio-Signature');
        return res.status(403).send('Forbidden');
    }

    //constructing the full URL that Twilio accessed.
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const host = req.headers['x-forwarded-host'] || req.get('host');
    const url = `${protocol}://${host}${req.originalUrl}`;

    const isValid = twilio.validateRequest(
        process.env.TWILIO_AUTH_TOKEN || '',
        twilioSignature,
        url,
        req.body
    );



    if (isValid) {
        next();
    } else {
        console.warn(`Twilio validation failed.`);
        res.status(403).send('Forbidden: Invalid Signature');
    }
};
