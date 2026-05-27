import { InjectQueue } from '@nestjs/bullmq';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { CLICKS_QUEUE } from '../queue/queue.module';
import { CLICK_BATCH_JOB, ClickBatchJobPayload } from './click-job.types';
import type { ClickBatchItemDto } from './dto/click-batch.dto';

export interface EnqueueResult {
  accepted: number;
  jobIds: string[];
}

@Injectable()
export class ClicksService {
  private readonly logger = new Logger(ClicksService.name);

  constructor(
    @InjectQueue(CLICKS_QUEUE)
    private readonly clicksQueue: Queue<ClickBatchJobPayload>,
  ) {}

  async enqueueBatches(patientId: string, batches: ClickBatchItemDto[]): Promise<EnqueueResult> {
    if (batches.length === 0) {
      throw new BadRequestException('At least one batch is required');
    }

    const jobs = batches.map((batch) => {
      const firstClick = new Date(batch.firstClickAt);
      const lastClick = new Date(batch.lastClickAt);
      if (Number.isNaN(firstClick.getTime()) || Number.isNaN(lastClick.getTime())) {
        throw new BadRequestException(`Invalid timestamps for batch ${batch.localBatchId}`);
      }
      if (lastClick.getTime() < firstClick.getTime()) {
        throw new BadRequestException(
          `lastClickAt must be >= firstClickAt for batch ${batch.localBatchId}`,
        );
      }
      const bucketDate = lastClick.toISOString().slice(0, 10);
      return {
        name: CLICK_BATCH_JOB,
        data: {
          patientId,
          localBatchId: batch.localBatchId,
          clickCount: batch.clickCount,
          firstClickAt: firstClick.toISOString(),
          lastClickAt: lastClick.toISOString(),
          bucketDate,
        } satisfies ClickBatchJobPayload,
        opts: {
          jobId: `${patientId}--${batch.localBatchId}`,
        },
      };
    });

    const added = await this.clicksQueue.addBulk(jobs);
    this.logger.log(`Enqueued ${added.length} click batches for patient=${patientId}`);
    return {
      accepted: added.length,
      jobIds: added.map((job) => job.id ?? ''),
    };
  }
}
