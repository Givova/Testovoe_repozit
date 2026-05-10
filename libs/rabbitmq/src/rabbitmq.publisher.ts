import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readNumber } from '@app/common';
import { RabbitConnection } from './rabbitmq.connection';
import { RABBITMQ_TOPOLOGY, RabbitTopology } from './rabbitmq.constants';

@Injectable()
export class RabbitPublisher {
  private readonly logger = new Logger(RabbitPublisher.name);

  constructor(
    private readonly connection: RabbitConnection,
    private readonly config: ConfigService,
    @Inject(RABBITMQ_TOPOLOGY) private readonly topology: RabbitTopology,
  ) {}

  async publishJson<T>(message: T, routingKey = this.topology.routingKey): Promise<void> {
    const attempts = readNumber(this.config.get<string>('MAX_PUBLISH_ATTEMPTS'), 3);
    let lastError: unknown;

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        await this.publishOnce(message, routingKey);
        return;
      } catch (error) {
        lastError = error;
        this.logger.warn(`Publish attempt ${attempt} failed`);
        await this.sleep(300 * attempt);
      }
    }

    this.logger.error('RabbitMQ publish failed after retries', lastError as Error);
    throw new ServiceUnavailableException('RabbitMQ is not available');
  }

  async publishToRetry<T>(message: T, delayMs: number, routingKey = this.topology.routingKey): Promise<void> {
    const channel = await this.connection.getChannel();
    const body = Buffer.from(JSON.stringify(message));

    const accepted = channel.publish(this.topology.retryExchange, routingKey, body, {
      contentType: 'application/json',
      persistent: true,
      expiration: String(delayMs),
    });

    if (!accepted) {
      await new Promise((resolve) => channel.once('drain', resolve));
    }

    await channel.waitForConfirms();
  }

  async publishToDlq<T>(message: T, routingKey = this.topology.routingKey): Promise<void> {
    const channel = await this.connection.getChannel();
    const body = Buffer.from(JSON.stringify(message));

    channel.publish(this.topology.dlx, routingKey, body, {
      contentType: 'application/json',
      persistent: true,
    });

    await channel.waitForConfirms();
  }

  private async publishOnce<T>(message: T, routingKey: string): Promise<void> {
    const channel = await this.connection.getChannel();
    const body = Buffer.from(JSON.stringify(message));

    const accepted = channel.publish(this.topology.exchange, routingKey, body, {
      contentType: 'application/json',
      persistent: true,
    });

    if (!accepted) {
      await new Promise((resolve) => channel.once('drain', resolve));
    }

    await channel.waitForConfirms();
    this.logger.log('Notification event queued');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
