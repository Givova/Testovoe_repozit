import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { ProducerAppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(ProducerAppModule);
  const config = app.get(ConfigService);

  const allowedOrigins = config
    .get<string>('FRONTEND_ORIGIN', 'http://localhost:8080,http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const documentConfig = new DocumentBuilder()
    .setTitle('Rabbit Telegram Producer')
    .setDescription('HTTP API for publishing Telegram notification events')
    .setVersion('1.0.0')
    .build();

  const document = SwaggerModule.createDocument(app, documentConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(config.get<number>('PRODUCER_PORT', 3000));
}

void bootstrap();
