import { DataSource } from 'typeorm';
import { Call } from './src/calls/entities/call.entity';

export default new DataSource({
    type: 'sqlite',
    database: 'ivr.db',
    entities: [Call],
    migrations: ['src/migrations/*.ts'],
});
