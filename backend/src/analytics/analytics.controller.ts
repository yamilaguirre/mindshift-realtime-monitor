import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';
import { DashboardQueryDto } from './dto/dashboard-query.dto';

@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('counter')
  async counter(@Query() query: DashboardQueryDto) {
    const bucketDate = query.date ?? this.analyticsService.todayBucket();
    const totalClicks = await this.analyticsService.getCounter(bucketDate);
    return { bucketDate, totalClicks };
  }

  @Get('top')
  async top(@Query() query: DashboardQueryDto) {
    const bucketDate = query.date ?? this.analyticsService.todayBucket();
    const top = await this.analyticsService.getTop(bucketDate, 10);
    return { bucketDate, top };
  }

  @Get('dashboard')
  dashboard(@Query() query: DashboardQueryDto) {
    const bucketDate = query.date ?? this.analyticsService.todayBucket();
    return this.analyticsService.getDashboard(bucketDate);
  }
}
