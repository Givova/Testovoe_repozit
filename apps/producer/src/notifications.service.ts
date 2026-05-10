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

    await this.publisher.publishJson(event);

    return {
      eventId: event.eventId,
      status: 'queued',
    };
  }
}
