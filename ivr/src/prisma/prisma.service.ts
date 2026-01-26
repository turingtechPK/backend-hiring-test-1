import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

// Dynamic import for ESM Prisma client in CommonJS NestJS
let PrismaClient: any;

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private client: any;

  async onModuleInit() {
    const prismaModule = await import('../../prisma/generated/prisma/client.js');
    PrismaClient = prismaModule.PrismaClient;
    
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL,
    });
    this.client = new PrismaClient({ adapter });
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client?.$disconnect();
  }

  get call() {
    return this.client.call;
  }
}
