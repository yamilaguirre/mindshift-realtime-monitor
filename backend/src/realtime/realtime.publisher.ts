import { Inject, Injectable, Logger } from '@nestjs/common';
import type Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.module';
import { RedisKeys } from './redis.keys';
import type { MetricsUpdatePayload } from './realtime.types';

@Injectable()
export class RealtimePublisher {
  private readonly logger = new Logger(RealtimePublisher.name);

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async publishMetricsUpdate(payload: MetricsUpdatePayload): Promise<void> {
    try {
      await this.redis.publish(RedisKeys.channels.metrics, JSON.stringify(payload));
    } catch (err) {
      this.logger.error('Failed to publish metrics update', err as Error);
    }
  }
}
