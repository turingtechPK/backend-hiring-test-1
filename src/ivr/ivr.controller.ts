import { Controller, Post, Body, Header } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { IvrService } from './ivr.service';
import { CallsService } from '../calls/calls.service';

@ApiTags('ivr')
@Controller('ivr')
export class IvrController {
    private readonly forwardTo: string;

    constructor(
        private readonly ivrService: IvrService,
        private readonly callsService: CallsService,
        private readonly configService: ConfigService,
    ) {
        this.forwardTo = this.configService.get<string>('FORWARD_TO_PHONE')!;
    }

    // Incoming call
    @Post('incoming')
    @ApiOperation({ summary: 'Inbound call webhook' })
    @ApiConsumes('application/x-www-form-urlencoded')
    @Header('Content-Type', 'text/xml')
    async incoming(@Body() body: any) {
        await this.callsService.createIncomingCall(body.From, body.To);
        return this.ivrService.buildWelcomeMenu();
    }

    // Menu selection
    @Post('menu')
    @ApiOperation({ summary: 'IVR menu selection' })
    @ApiConsumes('application/x-www-form-urlencoded')
    @Header('Content-Type', 'text/xml')
    async menu(@Body() body: any) {
        const digits = body.Digits;

        if (digits === '1') {
            return this.ivrService.buildForwardCall(this.forwardTo);
        }

        if (digits === '2') {
            return this.ivrService.buildVoicemail();
        }

        return this.ivrService.buildInvalidOption();
    }

    // Voicemail callback
    @Post('voicemail')
    @ApiOperation({ summary: 'Voicemail recording callback' })
    @ApiConsumes('application/x-www-form-urlencoded')
    @Header('Content-Type', 'text/xml')
    async voicemail() {
        return this.ivrService.buildGoodbye();
    }
}
