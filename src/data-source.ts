import { DataSource } from 'typeorm';
import { Call } from './call/entities/call.entity'; // Replace with your actual entity path
import { ConfigService } from '@nestjs/config';
import { ConfigModule } from '@nestjs/config';

// Initialize ConfigService
ConfigModule.forRoot();
export const configService = new ConfigService();

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: configService.get<string>('DATABASE_URL'), // Use the DATABASE_URL environment variable
  entities: [Call], // List your entities here
  synchronize: false, // Disable auto-sync, use migrations instead
  migrationsRun: true, // Automatically run migrations
  migrations: [__dirname + '/migrations/*.ts'], // Path to migration files
  ssl: {
    rejectUnauthorized: false, // Required for Neon.tech
  },
});

// Initialize the DataSource instance for migration purposes
AppDataSource.initialize()
  .then(() => {
    console.log('DataSource has been initialized!');
  })
  .catch((err) => {
    console.error('Error during DataSource initialization:', err);
  });
