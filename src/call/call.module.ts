import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CallService } from './call.service';
import { CallController } from './call.controller';
import { Call } from './entities/call.entity';
import { CallRepository } from './call.repository';
import { TwilioModule } from '../twilio/twilio.module';
import { TypeOrmExModule } from '../typeorm-ex.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Call]),
    TypeOrmExModule.forCustomRepository([CallRepository]),
    TwilioModule,
  ],
  providers: [CallService],
  controllers: [CallController],
})
export class CallModule {}