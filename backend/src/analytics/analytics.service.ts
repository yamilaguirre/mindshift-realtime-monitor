import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type Redis from 'ioredis';
import { Repository } from 'typeorm';
import { DailyStats, Patient } from '../database/entities';
import { REDIS_CLIENT } from '../realtime/redis.module';
import { RedisKeys } from '../realtime/redis.keys';

export interface TopPatientEntry {
  patientId: string;
  fullName: string;
  email: string;
  clickCount: number;
}

export interface DashboardSnapshot {
  bucketDate: string;
  totalClicks: number;
  top: TopPatientEntry[];
  source: 'redis' | 'postgres';
}

@Injectable()
export class AnalyticsService {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    @InjectRepository(DailyStats)
    private readonly dailyStats: Repository<DailyStats>,
    @InjectRepository(Patient)
    private readonly patients: Repository<Patient>,
  ) {}

  todayBucket(): string {
    return new Date().toISOString().slice(0, 10);
  }

  async getCounter(bucketDate: string): Promise<number> {
    const fromRedis = await this.redis.get(RedisKeys.globalCounter(bucketDate));
    if (fromRedis !== null) {
      return Number(fromRedis);
    }
    const rows = await this.dailyStats
      .createQueryBuilder('d')
      .select('COALESCE(SUM(d.clickCount), 0)', 'total')
      .where('d.bucketDate = :bucketDate', { bucketDate })
      .getRawOne<{ total: string }>();
    return rows ? Number(rows.total) : 0;
  }

  async getTop(bucketDate: string, limit = 10): Promise<TopPatientEntry[]> {
    const redisKey = RedisKeys.topRanking(bucketDate);
    const exists = await this.redis.exists(redisKey);
    if (exists === 1) {
      const raw = await this.redis.zrevrange(redisKey, 0, limit - 1, 'WITHSCORES');
      return this.hydrateTop(this.pairs(raw));
    }
    const rows = await this.dailyStats
      .createQueryBuilder('d')
      .select(['d.patientId AS "patientId"', 'd.clickCount AS "clickCount"'])
      .where('d.bucketDate = :bucketDate', { bucketDate })
      .orderBy('d.clickCount', 'DESC')
      .limit(limit)
      .getRawMany<{ patientId: string; clickCount: string }>();
    return this.hydrateTop(
      rows.map((row) => ({ patientId: row.patientId, clickCount: Number(row.clickCount) })),
    );
  }

  async getDashboard(bucketDate: string): Promise<DashboardSnapshot> {
    const hasRedis = (await this.redis.exists(RedisKeys.globalCounter(bucketDate))) === 1;
    const [totalClicks, top] = await Promise.all([
      this.getCounter(bucketDate),
      this.getTop(bucketDate, 10),
    ]);
    return {
      bucketDate,
      totalClicks,
      top,
      source: hasRedis ? 'redis' : 'postgres',
    };
  }

  private pairs(raw: string[]): Array<{ patientId: string; clickCount: number }> {
    const result: Array<{ patientId: string; clickCount: number }> = [];
    for (let i = 0; i < raw.length; i += 2) {
      result.push({ patientId: raw[i], clickCount: Number(raw[i + 1]) });
    }
    return result;
  }

  private async hydrateTop(
    entries: Array<{ patientId: string; clickCount: number }>,
  ): Promise<TopPatientEntry[]> {
    if (entries.length === 0) return [];
    const patients = await this.patients
      .createQueryBuilder('p')
      .where('p.id IN (:...ids)', { ids: entries.map((e) => e.patientId) })
      .getMany();
    const byId = new Map(patients.map((p) => [p.id, p]));
    return entries.map((entry) => {
      const patient = byId.get(entry.patientId);
      return {
        patientId: entry.patientId,
        fullName: patient?.fullName ?? 'Unknown',
        email: patient?.email ?? 'unknown@mindshift.local',
        clickCount: entry.clickCount,
      };
    });
  }
}
