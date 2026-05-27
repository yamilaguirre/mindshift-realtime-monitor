import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { ClicksService } from './clicks.service';
import { ClickBatchUploadDto } from './dto/click-batch.dto';

@UseGuards(JwtAuthGuard)
@Controller('clicks')
export class ClicksController {
  constructor(private readonly clicksService: ClicksService) {}

  @Post('batch')
  @HttpCode(HttpStatus.ACCEPTED)
  async ingest(@CurrentUser() user: AuthenticatedUser, @Body() dto: ClickBatchUploadDto) {
    const result = await this.clicksService.enqueueBatches(user.id, dto.batches);
    return {
      status: 'queued',
      patientId: user.id,
      accepted: result.accepted,
      jobIds: result.jobIds,
    };
  }
}
