import { Injectable, CanActivate, ExecutionContext, Logger, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { validateRequest } from 'twilio';

@Injectable()
export class TwilioSignatureGuard implements CanActivate {
  private readonly logger = new Logger(TwilioSignatureGuard.name);

  constructor(private configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    
    const twilioSignature = request.header('X-Twilio-Signature');

    // Block if no signature
    if (!twilioSignature) {
      this.logger.warn('Blocked request missing X-Twilio-Signature');
      throw new ForbiddenException('Forbidden: Missing signature');
    }

    // Construct the full URL that Twilio accessed (important for ngrok/proxies)
    const protocol = request.headers['x-forwarded-proto'] || request.protocol;
    const host = request.headers['x-forwarded-host'] || request.get('host');
    const url = `${protocol}://${host}${request.originalUrl}`;

    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN') || '';

    const isValid = validateRequest(
      authToken,
      twilioSignature,
      url,
      request.body
    );

    if (isValid) {
      this.logger.debug(`Twilio signature validated for ${request.originalUrl}`);
      return true;
    } else {
      this.logger.warn(`Twilio validation failed for URL: ${url}`);
      throw new ForbiddenException('Forbidden: Invalid Signature');
    }
  }
}
