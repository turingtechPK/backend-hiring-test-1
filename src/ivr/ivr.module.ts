import { Module } from '@nestjs/common';
import { IvrController } from './ivr.controller';
import { IvrService } from './ivr.service';
import { CallsModule } from '../calls/calls.module';

@Module({
  imports: [CallsModule],
  controllers: [IvrController],
  providers: [IvrService],
})
export class IvrModule { }
