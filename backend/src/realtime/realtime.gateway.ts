import { Inject, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type Redis from 'ioredis';
import type { Server, Socket } from 'socket.io';
import { AnalyticsService } from '../analytics/analytics.service';
import { REDIS_SUBSCRIBER } from './redis.module';
import { RedisKeys } from './redis.keys';
import { REALTIME_EVENTS, MetricsUpdatePayload } from './realtime.types';

@WebSocketGateway({
  cors: { origin: true, credentials: true },
  transports: ['websocket', 'polling'],
})
export class RealtimeGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy
{
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(
    @Inject(REDIS_SUBSCRIBER) private readonly subscriber: Redis,
    private readonly analyticsService: AnalyticsService,
  ) {}

  async onModuleInit() {
    await this.subscriber.subscribe(RedisKeys.channels.metrics);
    this.subscriber.on('message', (channel, raw) => {
      if (channel !== RedisKeys.channels.metrics) return;
      try {
        const payload = JSON.parse(raw) as MetricsUpdatePayload;
        this.server?.emit(REALTIME_EVENTS.METRICS_UPDATE, payload);
      } catch (err) {
        this.logger.error('Invalid metrics payload on Redis channel', err as Error);
      }
    });
    this.logger.log(`Subscribed to ${RedisKeys.channels.metrics}`);
  }

  async onModuleDestroy() {
    await this.subscriber.unsubscribe(RedisKeys.channels.metrics);
  }

  async handleConnection(client: Socket) {
    this.logger.debug(`socket connected id=${client.id}`);
    const bucketDate = this.analyticsService.todayBucket();
    const snapshot = await this.analyticsService.getDashboard(bucketDate);
    client.emit(REALTIME_EVENTS.METRICS_UPDATE, {
      bucketDate: snapshot.bucketDate,
      totalClicks: snapshot.totalClicks,
      topPatients: snapshot.top.map((entry) => ({
        patientId: entry.patientId,
        clickCount: entry.clickCount,
      })),
      emittedAt: new Date().toISOString(),
    } satisfies MetricsUpdatePayload);
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`socket disconnected id=${client.id}`);
  }

  @SubscribeMessage('snapshot:request')
  async snapshotRequest(@ConnectedSocket() client: Socket, @MessageBody() data: { date?: string }) {
    const bucketDate = data?.date ?? this.analyticsService.todayBucket();
    const snapshot = await this.analyticsService.getDashboard(bucketDate);
    client.emit(REALTIME_EVENTS.METRICS_UPDATE, {
      bucketDate: snapshot.bucketDate,
      totalClicks: snapshot.totalClicks,
      topPatients: snapshot.top.map((entry) => ({
        patientId: entry.patientId,
        clickCount: entry.clickCount,
      })),
      emittedAt: new Date().toISOString(),
    } satisfies MetricsUpdatePayload);
  }
}
