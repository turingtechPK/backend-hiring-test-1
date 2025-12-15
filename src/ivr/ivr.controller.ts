import { Controller, Post, Body, Header } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { IvrService } from './ivr.service';
import { CallsService } from '../calls/calls.service';

@ApiTags('ivr')
@Controller('ivr')
export class IvrController {

    constructor(
        private readonly ivrService: IvrService,
        private readonly callsService: CallsService,
    ) { }

    @Post('incoming')
    @ApiOperation({ summary: 'Inbound call webhook' })
    @ApiConsumes('application/x-www-form-urlencoded')
    @Header('Content-Type', 'text/xml')
    async incoming(@Body() body: any) {
        await this.callsService.createIncomingCall(body.From, body.To);
        return this.ivrService.buildWelcomeMenu();
    }
}
