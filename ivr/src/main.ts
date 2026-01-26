import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ZodValidationPipe } from 'nestjs-zod';
import { AppModule } from '@/app.module';
import * as express from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Twilio sends application/x-www-form-urlencoded - parse it as JSON for easier handling
  app.use(express.urlencoded({ extended: true }));

  // Enable Zod validation globally
  app.useGlobalPipes(new ZodValidationPipe());

  // Setup Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('Twilio IVR API')
    .setDescription('API for managing Twilio call forwarding and voicemail')
    .setVersion('1.0')
    .addTag('twilio', 'Twilio webhook endpoints')
    .addTag('calls', 'Call activity feed endpoints')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  // Enable CORS for development
  app.enableCors();

  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  const appUrl = await app.getUrl();
  console.log(`Application is running on: ${appUrl}`);
  console.log(`Swagger documentation: ${appUrl}/api`);
}
bootstrap();
