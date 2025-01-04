import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Call } from './call/entities/call.entity';
import { CallModule } from './call/call.module'; 
import { TwilioModule } from './twilio/twilio.module';
import { ConfigAppModule } from './config/config.module';
import { configService } from './data-source';
import { CallRepository } from './call/call.repository';


@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: configService.get<string>('DATABASE_URL'), // Using environment variable for security
      entities: [Call],
      synchronize: false, // use migrations instead
      migrationsRun: true, // Automatically run migrations
      migrations: [__dirname + '/migrations/*.ts'], 
      ssl: {
        rejectUnauthorized: false, // Required for Neon.tech
      },
    }),
    CallModule,
    TwilioModule,
    ConfigAppModule,
  ],
})
export class AppModule {}

