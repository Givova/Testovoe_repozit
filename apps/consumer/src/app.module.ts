import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { IdempotencyModule } from '@app/idempotency';
import { RabbitModule } from '@app/rabbitmq';
import { TelegramModule } from '@app/telegram';
import { NotificationWorkerService } from './notification-worker.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    RabbitModule,
    TelegramModule,
    IdempotencyModule,
  ],
  providers: [NotificationWorkerService],
})
export class ConsumerAppModule {}
