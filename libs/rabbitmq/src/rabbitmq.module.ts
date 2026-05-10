import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RabbitPublisher } from './rabbitmq.publisher';
import { RabbitConnection } from './rabbitmq.connection';
import { RABBITMQ_TOPOLOGY, RabbitTopology } from './rabbitmq.constants';

@Module({
  providers: [
    RabbitConnection,
    RabbitPublisher,
    {
      provide: RABBITMQ_TOPOLOGY,
      inject: [ConfigService],
      useFactory: (config: ConfigService): RabbitTopology => ({
        exchange: config.get<string>('RABBITMQ_EXCHANGE', 'notifications.exchange'),
        queue: config.get<string>('RABBITMQ_QUEUE', 'notifications.queue'),
        routingKey: config.get<string>('RABBITMQ_ROUTING_KEY', 'notification.created'),
        retryExchange: config.get<string>('RABBITMQ_RETRY_EXCHANGE', 'notifications.retry.exchange'),
        retryQueue: config.get<string>('RABBITMQ_RETRY_QUEUE', 'notifications.retry.queue'),
        dlx: config.get<string>('RABBITMQ_DLX', 'notifications.dlx'),
        dlq: config.get<string>('RABBITMQ_DLQ', 'notifications.dlq'),
      }),
    },
  ],
  exports: [RabbitConnection, RabbitPublisher, RABBITMQ_TOPOLOGY],
})
export class RabbitModule {}
