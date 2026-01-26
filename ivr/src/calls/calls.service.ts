import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/prisma/prisma.service';



export interface CreateCallDto {
  callSid: string;
  from: string;
  to: string;
  direction?: string;
  status: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  meta?: any;
}

export interface UpdateCallDto {
  status?: string;
  digitsPressed?: string;
  forwardedTo?: string;
  recordingUrl?: string;
  recordingSid?: string;
  duration?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  meta?: any;
}

export interface CallQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  from?: string;
}

@Injectable()
export class CallsService {
  constructor(private prisma: PrismaService) {}

  async createCall(data: CreateCallDto) {
    return this.prisma.call.create({
      data: {
        callSid: data.callSid,
        from: data.from,
        to: data.to,
        direction: data.direction || 'inbound',
        status: data.status,
        meta: data.meta || null,
      },
    });
  }

  async updateCallByCallSid(callSid: string, data: UpdateCallDto) {
    return this.prisma.call.update({
      where: { callSid },
      data,
    });
  }

  async findCallByCallSid(callSid: string) {
    return this.prisma.call.findUnique({
      where: { callSid },
    });
  }

  async findCallById(id: string) {
    return this.prisma.call.findUnique({
      where: { id },
    });
  }

  async findAllCalls(params: CallQueryParams) {
    const { page = 1, limit = 20, status, from } = params;
    const skip = (page - 1) * limit;

    const where = {
      ...(status && { status }),
      ...(from && { from }),
    };

    const [calls, total] = await Promise.all([
      this.prisma.call.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.call.count({ where }),
    ]);

    return {
      data: calls,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async upsertCallByCallSid(callSid: string, createData: CreateCallDto, updateData: UpdateCallDto) {
    return this.prisma.call.upsert({
      where: { callSid },
      create: {
        callSid: createData.callSid,
        from: createData.from,
        to: createData.to,
        direction: createData.direction || 'inbound',
        status: createData.status,
        meta: createData.meta || null,
      },
      update: updateData,
    });
  }
}
