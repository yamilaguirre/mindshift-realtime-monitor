import 'reflect-metadata';
import * as path from 'path';
import { config as loadEnv } from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';
import { ClickBatch, DailyStats, Patient } from './entities';

loadEnv({ path: path.resolve(process.cwd(), '..', '.env') });
loadEnv();

const toInt = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.POSTGRES_HOST ?? 'localhost',
  port: toInt(process.env.POSTGRES_PORT, 5432),
  username: process.env.POSTGRES_USER ?? 'mindshift',
  password: process.env.POSTGRES_PASSWORD ?? 'mindshift',
  database: process.env.POSTGRES_DB ?? 'mindshift',
  entities: [Patient, ClickBatch, DailyStats],
  migrations: [path.resolve(__dirname, 'migrations/*.{ts,js}')],
  migrationsTableName: 'typeorm_migrations',
  synchronize: false,
  logging: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
};

export const AppDataSource = new DataSource(dataSourceOptions);
