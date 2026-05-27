import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { PostgresConfig } from '../config/configuration';
import { ClickBatch, DailyStats, Patient } from './entities';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const pg = config.get<PostgresConfig>('postgres');
        if (!pg) throw new Error('Postgres configuration is missing');
        return {
          type: 'postgres',
          host: pg.host,
          port: pg.port,
          username: pg.user,
          password: pg.password,
          database: pg.database,
          entities: [Patient, ClickBatch, DailyStats],
          synchronize: false,
          autoLoadEntities: true,
          logging: ['error', 'warn'],
        };
      },
    }),
  ],
})
export class DatabaseModule {}
