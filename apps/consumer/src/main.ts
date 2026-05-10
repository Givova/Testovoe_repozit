import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConsumerAppModule } from './app.module';

async function bootstrap(): Promise<void> {
  await NestFactory.createApplicationContext(ConsumerAppModule);
}

void bootstrap();
