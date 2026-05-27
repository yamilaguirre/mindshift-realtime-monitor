import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsModule } from '../analytics/analytics.module';
import { AuthModule } from '../auth/auth.module';
import { ClickBatch, DailyStats } from '../database/entities';
import { CLICKS_QUEUE } from '../queue/queue.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { ClickBatchProcessor } from './click-batch.processor';
import { ClicksController } from './clicks.controller';
import { ClicksService } from './clicks.service';

@Module({
  imports: [
    AuthModule,
    AnalyticsModule,
    RealtimeModule,
    TypeOrmModule.forFeature([ClickBatch, DailyStats]),
    BullModule.registerQueue({ name: CLICKS_QUEUE }),
  ],
  controllers: [ClicksController],
  providers: [ClicksService, ClickBatchProcessor],
  exports: [ClicksService],
})
export class ClicksModule {}
