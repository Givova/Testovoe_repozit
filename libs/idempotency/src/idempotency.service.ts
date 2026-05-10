import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { readNumber } from '@app/common';

@Injectable()
export class IdempotencyService implements OnModuleDestroy {
  private readonly logger = new Logger(IdempotencyService.name);
  private readonly redis: Redis;
  private readonly ttlSeconds: number;

  constructor(private readonly config: ConfigService) {
    this.redis = new Redis(config.get<string>('REDIS_URL', 'redis://localhost:6379'), {
      maxRetriesPerRequest: 2,
      lazyConnect: false,
    });
    this.ttlSeconds = readNumber(config.get<string>('IDEMPOTENCY_TTL_SECONDS'), 86400);
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit();
  }

  async isProcessed(eventId: string): Promise<boolean> {
    const exists = await this.redis.exists(this.key(eventId));
    return exists === 1;
  }

  async markProcessed(eventId: string): Promise<void> {
    await this.redis.set(this.key(eventId), '1', 'EX', this.ttlSeconds);
    this.logger.log(`Event marked as processed: ${eventId}`);
  }

  private key(eventId: string): string {
    return `processed:event:${eventId}`;
  }
}
