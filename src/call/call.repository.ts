import { Repository } from 'typeorm';
import { Call } from './entities/call.entity';
import { CustomRepository } from '../typeorm-ex.decorator';

@CustomRepository(Call)
export class CallRepository extends Repository<Call> {
  // Add any custom methods if needed
}