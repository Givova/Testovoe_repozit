import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  NotificationEvent,
  TELEGRAM_NOTIFICATION_CREATED,
} from '@app/common';
import { RabbitPublisher } from '@app/rabbitmq';
import { CreateNotificationDto } from './dto/create-notification.dto';

@Injectable()
export class NotificationsService {
  private readonly stats = {
    queued: 0,
    failed: 0,
    lastEventId: null as string | null,
    lastQueuedAt: null as string | null,
    startedAt: new Date().toISOString(),
  };

  constructor(private readonly publisher: RabbitPublisher) {}

  async queueNotification(dto: CreateNotificationDto): Promise<{ eventId: string; status: 'queued' }> {
    const event: NotificationEvent = {
      eventId: randomUUID(),
      type: TELEGRAM_NOTIFICATION_CREATED,
      occurredAt: new Date().toISOString(),
      payload: {
        chatId: dto.chatId,
        message: dto.message,
      },
      metadata: {
        source: 'producer-service',
        correlationId: randomUUID(),
      },
    };

    try {
      await this.publisher.publishJson(event);
    } catch (error) {
      this.stats.failed += 1;
      throw error;
    }

    this.stats.queued += 1;
    this.stats.lastEventId = event.eventId;
    this.stats.lastQueuedAt = event.occurredAt;

    return {
      eventId: event.eventId,
      status: 'queued',
    };
  }

  getStats(): typeof this.stats {
    return this.stats;
  }
}
