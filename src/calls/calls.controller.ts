import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CallsService } from './calls.service';
import { Call } from './entities/call.entity';

@ApiTags('calls')
@Controller('calls')
export class CallsController {
    constructor(private readonly callsService: CallsService) { }

    @Get()
    @ApiOperation({
        summary: 'List all incoming calls',
        description: 'Returns all calls received by the IVR with their current status.',
    })
    @ApiResponse({
        status: 200,
        description: 'List of calls',
        type: [Call],
    })
    getAllCalls() {
        return this.callsService.findAll();
    }
}
