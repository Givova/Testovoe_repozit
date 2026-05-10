import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import type { ConfirmChannel } from 'amqplib';
import { RABBITMQ_TOPOLOGY, RabbitTopology } from './rabbitmq.constants';

@Injectable()
export class RabbitConnection implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitConnection.name);
  private connection?: Awaited<ReturnType<typeof amqp.connect>>;
  private channel?: ConfirmChannel;

  constructor(
    private readonly config: ConfigService,
    @Inject(RABBITMQ_TOPOLOGY) private readonly topology: RabbitTopology,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }

  async getChannel(): Promise<ConfirmChannel> {
    if (!this.channel) {
      await this.connect();
    }

    return this.channel as ConfirmChannel;
  }

  private async connect(): Promise<void> {
    const url = this.config.get<string>('RABBITMQ_URL', 'amqp://guest:guest@localhost:5672');
    this.connection = await amqp.connect(url);
    this.channel = await this.connection.createConfirmChannel();

    this.connection.on('error', (error) => {
      this.logger.error(`RabbitMQ connection error: ${error.message}`);
      this.channel = undefined;
    });

    this.connection.on('close', () => {
      this.logger.warn('RabbitMQ connection closed');
      this.channel = undefined;
    });

    await this.assertTopology(this.channel);
    this.logger.log('RabbitMQ topology is ready');
  }

  private async assertTopology(channel: ConfirmChannel): Promise<void> {
    const t = this.topology;

    await channel.assertExchange(t.exchange, 'direct', { durable: true });
    await channel.assertExchange(t.retryExchange, 'direct', { durable: true });
    await channel.assertExchange(t.dlx, 'direct', { durable: true });

    await channel.assertQueue(t.queue, {
      durable: true,
      deadLetterExchange: t.dlx,
    });
    await channel.bindQueue(t.queue, t.exchange, t.routingKey);

    await channel.assertQueue(t.retryQueue, {
      durable: true,
      deadLetterExchange: t.exchange,
      deadLetterRoutingKey: t.routingKey,
    });
    await channel.bindQueue(t.retryQueue, t.retryExchange, t.routingKey);

    await channel.assertQueue(t.dlq, { durable: true });
    await channel.bindQueue(t.dlq, t.dlx, t.routingKey);
  }
}
