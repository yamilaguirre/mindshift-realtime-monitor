import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { AnalyticsModule } from './analytics/analytics.module';
import { AuthModule } from './auth/auth.module';
import { ClicksModule } from './clicks/clicks.module';
import { configuration } from './config/configuration';
import { buildLoggerOptions } from './config/logger.config';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { PatientsModule } from './patients/patients.module';
import { QueueModule } from './queue/queue.module';
import { RealtimeModule } from './realtime/realtime.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      cache: true,
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        buildLoggerOptions(
          config.get<string>('app.logLevel', 'info'),
          config.get<string>('app.nodeEnv', 'development'),
        ),
    }),
    DatabaseModule,
    QueueModule,
    PatientsModule,
    AuthModule,
    AnalyticsModule,
    RealtimeModule,
    ClicksModule,
    HealthModule,
  ],
})
export class AppModule {}
