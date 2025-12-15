import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Call, CallStatus } from './entities/call.entity';

@Injectable()
export class CallsService {
    constructor(
        @InjectRepository(Call)
        private readonly callRepo: Repository<Call>,
    ) { }

    createIncomingCall(from: string, to: string) {
        const call = this.callRepo.create({
            from,
            to,
            status: CallStatus.IN_PROGRESS,
        });

        return this.callRepo.save(call);
    }

    findAll() {
        return this.callRepo.find({
            order: { createdAt: 'DESC' },
        });
    }
}
