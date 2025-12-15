import { Module } from '@nestjs/common';
import { CallsModule } from './calls/calls.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { IvrModule } from './ivr/ivr.module';

@Module({
  imports: [ConfigModule.forRoot({
    isGlobal: true,
  }),
  TypeOrmModule.forRootAsync({
    imports: [ConfigModule],
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({
      type: 'sqlite',
      database: config.get('DB_NAME'),
      autoLoadEntities: true,
      synchronize: false,
      migrations: ['dist/migrations/*.js'],
    }),
  }),
    CallsModule, IvrModule],
})
export class AppModule { }
