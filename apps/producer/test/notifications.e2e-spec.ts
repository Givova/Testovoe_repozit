import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { RabbitConnection, RabbitPublisher } from '@app/rabbitmq';
import { ProducerAppModule } from '../src/app.module';

describe('Producer notifications API', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ProducerAppModule],
    })
      .overrideProvider(RabbitPublisher)
      .useValue({
        publishJson: jest.fn().mockResolvedValue(undefined),
      })
      .overrideProvider(RabbitConnection)
      .useValue({
        getChannel: jest.fn(),
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('queues a valid notification', async () => {
    const response = await request(app.getHttpServer())
      .post('/notifications')
      .send({
        chatId: '100500',
        message: 'Hello',
      })
      .expect(201);

    expect(response.body).toEqual({
      eventId: expect.any(String),
      status: 'queued',
    });
  });
});
