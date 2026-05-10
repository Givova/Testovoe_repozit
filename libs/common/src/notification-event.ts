export const TELEGRAM_NOTIFICATION_CREATED = 'telegram.notification.created';

export interface NotificationPayload {
  chatId?: string;
  message: string;
}

export interface EventMetadata {
  source: string;
  correlationId: string;
  retryAttempt?: number;
}

export interface NotificationEvent {
  eventId: string;
  type: typeof TELEGRAM_NOTIFICATION_CREATED;
  occurredAt: string;
  payload: NotificationPayload;
  metadata: EventMetadata;
}
