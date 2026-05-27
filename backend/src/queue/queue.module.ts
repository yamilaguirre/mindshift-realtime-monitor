import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ClicksQueueConfig, RedisConfig } from '../config/configuration';

export const CLICKS_QUEUE = 'clicks-ingestion';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redis = config.get<RedisConfig>('redis');
        if (!redis) throw new Error('Redis configuration is missing');
        return {
          connection: {
            host: redis.host,
            port: redis.port,
            password: redis.password,
            maxRetriesPerRequest: null,
          },
          defaultJobOptions: {
            attempts: 5,
            backoff: { type: 'exponential', delay: 1_000 },
            removeOnComplete: { count: 1000, age: 24 * 3600 },
            removeOnFail: { count: 5000 },
          },
        };
      },
    }),
    BullModule.registerQueueAsync({
      name: CLICKS_QUEUE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const cfg = config.get<ClicksQueueConfig>('clicksQueue');
        return { name: cfg?.name ?? CLICKS_QUEUE };
      },
    }),
  ],
  exports: [BullModule],
})
export class QueueModule {}
