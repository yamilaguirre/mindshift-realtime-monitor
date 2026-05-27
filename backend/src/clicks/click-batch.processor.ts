import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import type { Job } from 'bullmq';
import type Redis from 'ioredis';
import { DataSource, Repository } from 'typeorm';
import { AnalyticsService } from '../analytics/analytics.service';
import type { ClicksQueueConfig } from '../config/configuration';
import { ClickBatch, DailyStats } from '../database/entities';
import { CLICKS_QUEUE } from '../queue/queue.module';
import { RedisKeys, REDIS_TTL_SECONDS } from '../realtime/redis.keys';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import { REDIS_CLIENT } from '../realtime/redis.module';
import { CLICK_BATCH_JOB, ClickBatchJobPayload } from './click-job.types';

@Processor(CLICKS_QUEUE)
export class ClickBatchProcessor extends WorkerHost {
  private readonly logger = new Logger(ClickBatchProcessor.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @InjectRepository(ClickBatch)
    private readonly clickBatches: Repository<ClickBatch>,
    @InjectRepository(DailyStats)
    private readonly dailyStats: Repository<DailyStats>,
    private readonly dataSource: DataSource,
    private readonly analyticsService: AnalyticsService,
    private readonly realtimePublisher: RealtimePublisher,
    config: ConfigService,
  ) {
    super();
    const queueConfig = config.get<ClicksQueueConfig>('clicksQueue');
    this.logger.log(
      `ClickBatchProcessor ready (concurrency=${queueConfig?.workerConcurrency ?? 8})`,
    );
  }

  async process(job: Job<ClickBatchJobPayload>): Promise<{ persisted: boolean }> {
    if (job.name !== CLICK_BATCH_JOB) {
      this.logger.warn(`Unknown job name '${job.name}', skipping`);
      return { persisted: false };
    }
    const { patientId, localBatchId, clickCount, firstClickAt, lastClickAt, bucketDate } = job.data;

    const persisted = await this.persistBatch({
      patientId,
      localBatchId,
      clickCount,
      firstClickAt,
      lastClickAt,
      bucketDate,
    });

    if (!persisted) {
      this.logger.debug(
        `Duplicate batch ignored: patient=${patientId} localBatchId=${localBatchId}`,
      );
      return { persisted: false };
    }

    await this.updateRedisCounters({ patientId, clickCount, bucketDate });
    await this.broadcastSnapshot(bucketDate);
    return { persisted: true };
  }

  private async persistBatch(payload: ClickBatchJobPayload): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const insertedRows = await manager.query(
        `INSERT INTO "click_batches"
           ("patientId", "localBatchId", "clickCount", "firstClickAt", "lastClickAt", "bucketDate")
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT ("patientId", "localBatchId") DO NOTHING
         RETURNING "id"`,
        [
          payload.patientId,
          payload.localBatchId,
          payload.clickCount,
          new Date(payload.firstClickAt),
          new Date(payload.lastClickAt),
          payload.bucketDate,
        ],
      );

      const inserted = Array.isArray(insertedRows) && insertedRows.length > 0;
      if (!inserted) return false;

      await manager.query(
        `INSERT INTO "daily_stats" ("patientId", "bucketDate", "clickCount", "updatedAt")
         VALUES ($1, $2, $3, now())
         ON CONFLICT ("patientId", "bucketDate")
         DO UPDATE SET "clickCount" = "daily_stats"."clickCount" + EXCLUDED."clickCount",
                       "updatedAt"  = now()`,
        [payload.patientId, payload.bucketDate, payload.clickCount],
      );

      return true;
    });
  }

  private async updateRedisCounters(input: {
    patientId: string;
    clickCount: number;
    bucketDate: string;
  }): Promise<void> {
    const globalKey = RedisKeys.globalCounter(input.bucketDate);
    const patientKey = RedisKeys.patientCounter(input.patientId, input.bucketDate);
    const topKey = RedisKeys.topRanking(input.bucketDate);

    const pipeline = this.redis.multi();
    pipeline.incrby(globalKey, input.clickCount);
    pipeline.expire(globalKey, REDIS_TTL_SECONDS);
    pipeline.incrby(patientKey, input.clickCount);
    pipeline.expire(patientKey, REDIS_TTL_SECONDS);
    pipeline.zincrby(topKey, input.clickCount, input.patientId);
    pipeline.expire(topKey, REDIS_TTL_SECONDS);
    await pipeline.exec();
  }

  private async broadcastSnapshot(bucketDate: string): Promise<void> {
    const [counter, topRaw] = await Promise.all([
      this.redis.get(RedisKeys.globalCounter(bucketDate)),
      this.redis.zrevrange(RedisKeys.topRanking(bucketDate), 0, 9, 'WITHSCORES'),
    ]);
    const topPatients: Array<{ patientId: string; clickCount: number }> = [];
    for (let i = 0; i < topRaw.length; i += 2) {
      topPatients.push({ patientId: topRaw[i], clickCount: Number(topRaw[i + 1]) });
    }
    await this.realtimePublisher.publishMetricsUpdate({
      bucketDate,
      totalClicks: counter ? Number(counter) : 0,
      topPatients,
      emittedAt: new Date().toISOString(),
    });
  }
}
