import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { CallsService } from './calls.service';

@ApiTags('calls')
@Controller('api/calls')
export class CallsController {
  constructor(private readonly callsService: CallsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all calls with pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'from', required: false, type: String })
  @ApiResponse({
    status: 200,
    description: 'Returns paginated list of calls',
  })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
  ) {
    return this.callsService.findAllCalls({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      status,
      from,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get call by ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns call details',
  })
  @ApiResponse({
    status: 404,
    description: 'Call not found',
  })
  async findOne(@Param('id') id: string) {
    return this.callsService.findCallById(id);
  }
}
