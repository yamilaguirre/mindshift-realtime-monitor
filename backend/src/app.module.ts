import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { configuration } from './config/configuration';
import { buildLoggerOptions } from './config/logger.config';
import { HealthModule } from './health/health.module';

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
    HealthModule,
  ],
})
export class AppModule {}
