import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CLICKS_QUEUE } from '../queue/queue.module';
import { ClicksController } from './clicks.controller';
import { ClicksService } from './clicks.service';

@Module({
  imports: [AuthModule, BullModule.registerQueue({ name: CLICKS_QUEUE })],
  controllers: [ClicksController],
  providers: [ClicksService],
  exports: [ClicksService],
})
export class ClicksModule {}
