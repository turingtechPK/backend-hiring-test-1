import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CallRepository } from './call.repository';
import { Call } from './entities/call.entity';

@Injectable()
export class CallService {
  constructor(
    @InjectRepository(CallRepository)
    private readonly callRepository: CallRepository,
  ) {}

  async logCall(data: Partial<Call>): Promise<Call> {
    const call = this.callRepository.create(data);
    return this.callRepository.save(call);
  }

  async getAllCalls(): Promise<Call[]> {
    return this.callRepository.find();
  }
}