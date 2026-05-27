import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { AuthModule } from './auth/auth.module';
import { configuration } from './config/configuration';
import { buildLoggerOptions } from './config/logger.config';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { PatientsModule } from './patients/patients.module';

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
    PatientsModule,
    AuthModule,
    HealthModule,
  ],
})
export class AppModule {}
