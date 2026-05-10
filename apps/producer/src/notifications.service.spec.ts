import { RabbitPublisher } from '@app/rabbitmq';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  it('queues a notification event with generated ids', async () => {
    const publisher = {
      publishJson: jest.fn().mockResolvedValue(undefined),
    } as unknown as RabbitPublisher;
    const service = new NotificationsService(publisher);

    const result = await service.queueNotification({
      chatId: '100500',
      message: 'Test message',
    });

    expect(result.status).toBe('queued');
    expect(result.eventId).toEqual(expect.any(String));
    expect(publisher.publishJson).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: result.eventId,
        type: 'telegram.notification.created',
        payload: {
          chatId: '100500',
          message: 'Test message',
        },
      }),
    );
  });
});
