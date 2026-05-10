import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ConsumeMessage } from 'amqplib';
import {
  nextRetryDelay,
  NotificationEvent,
  readNumber,
  TELEGRAM_NOTIFICATION_CREATED,
} from '@app/common';
import { IdempotencyService } from '@app/idempotency';
import { RabbitConnection, RabbitPublisher, RABBITMQ_TOPOLOGY, RabbitTopology } from '@app/rabbitmq';
import { TelegramService } from '@app/telegram';

@Injectable()
export class NotificationWorkerService implements OnModuleInit {
  private readonly logger = new Logger(NotificationWorkerService.name);

  constructor(
    private readonly rabbitConnection: RabbitConnection,
    private readonly publisher: RabbitPublisher,
    private readonly telegram: TelegramService,
    private readonly idempotency: IdempotencyService,
    private readonly config: ConfigService,
    @Inject(RABBITMQ_TOPOLOGY) private readonly topology: RabbitTopology,
  ) {}

  async onModuleInit(): Promise<void> {
    const channel = await this.rabbitConnection.getChannel();
    await channel.prefetch(5);
    await channel.consume(this.topology.queue, (message) => this.handleMessage(message), {
      noAck: false,
    });

    this.logger.log(`Consumer is listening queue: ${this.topology.queue}`);
  }

  private async handleMessage(message: ConsumeMessage | null): Promise<void> {
    if (!message) {
      return;
    }

    const channel = await this.rabbitConnection.getChannel();

    try {
      const event = this.parseMessage(message);

      if (await this.idempotency.isProcessed(event.eventId)) {
        this.logger.warn(`Duplicate event skipped: ${event.eventId}`);
        channel.ack(message);
        return;
      }

      await this.processEvent(event);
      await this.idempotency.markProcessed(event.eventId);
      channel.ack(message);
      this.logger.log(`Notification event processed: ${event.eventId}`);
    } catch (error) {
      await this.retryOrMoveToDlq(message, error);
    }
  }

  private parseMessage(message: ConsumeMessage): NotificationEvent {
    const event = JSON.parse(message.content.toString()) as NotificationEvent;

    if (!event.eventId || event.type !== TELEGRAM_NOTIFICATION_CREATED) {
      throw new Error('Unsupported or invalid event');
    }

    return event;
  }

  private async processEvent(event: NotificationEvent): Promise<void> {
    await this.telegram.sendMessage(event.payload.chatId, event.payload.message);
  }

  private async retryOrMoveToDlq(message: ConsumeMessage, error: unknown): Promise<void> {
    const channel = await this.rabbitConnection.getChannel();
    const event = this.safeParse(message);
    const attempt = (event?.metadata.retryAttempt || 0) + 1;
    const maxAttempts = readNumber(this.config.get<string>('MAX_RETRY_ATTEMPTS'), 3);

    if (!event || attempt > maxAttempts) {
      this.logger.error('Retry limit reached, moving event to DLQ', error as Error);
      await this.publisher.publishToDlq(event ?? this.rawMessage(message));
      channel.ack(message);
      return;
    }

    const retryDelay = nextRetryDelay(readNumber(this.config.get<string>('RETRY_DELAY_MS'), 5000), attempt);
    const nextEvent: NotificationEvent = {
      ...event,
      metadata: {
        ...event.metadata,
        retryAttempt: attempt,
      },
    };

    this.logger.warn(`Processing failed, retry ${attempt}/${maxAttempts} scheduled for ${event.eventId}`);
    await this.publisher.publishToRetry(nextEvent, retryDelay);
    channel.ack(message);
  }

  private safeParse(message: ConsumeMessage): NotificationEvent | null {
    try {
      return JSON.parse(message.content.toString()) as NotificationEvent;
    } catch {
      return null;
    }
  }

  private rawMessage(message: ConsumeMessage): { raw: string } {
    return {
      raw: message.content.toString(),
    };
  }
}
