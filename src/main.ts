// import { NestFactory } from '@nestjs/core';
// import { AppModule } from './app.module';
// import { configService } from './data-source';


// async function bootstrap() {
//   const app = await NestFactory.create(AppModule);
//   await app.listen(configService.get<number>('PORT') || 3000);
// }
// bootstrap();


import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configService } from './data-source';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const options = new DocumentBuilder()
    .setTitle('Twilio IVR API')
    .setDescription('API for handling incoming calls, call forwarding, and voicemail.')
    .setVersion('1.0')
    .addTag('twilio')
    .build();

  const document = SwaggerModule.createDocument(app, options);
  SwaggerModule.setup('api', app, document);

  await app.listen(configService.get<number>('PORT') || 3000);
}
bootstrap();
