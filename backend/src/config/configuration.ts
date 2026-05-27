export interface AppConfig {
  nodeEnv: string;
  port: number;
  logLevel: string;
}

export interface JwtConfig {
  secret: string;
  expiresIn: string;
}

export interface PostgresConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
}

export interface ClicksQueueConfig {
  name: string;
  workerConcurrency: number;
}

export interface AppConfiguration {
  app: AppConfig;
  jwt: JwtConfig;
  postgres: PostgresConfig;
  redis: RedisConfig;
  clicksQueue: ClicksQueueConfig;
}

const toInt = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const parsed = parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

export const configuration = (): AppConfiguration => ({
  app: {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: toInt(process.env.BACKEND_PORT, 3000),
    logLevel: process.env.BACKEND_LOG_LEVEL ?? 'info',
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'change-me-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  },
  postgres: {
    host: process.env.POSTGRES_HOST ?? 'localhost',
    port: toInt(process.env.POSTGRES_PORT, 5432),
    user: process.env.POSTGRES_USER ?? 'mindshift',
    password: process.env.POSTGRES_PASSWORD ?? 'mindshift',
    database: process.env.POSTGRES_DB ?? 'mindshift',
  },
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: toInt(process.env.REDIS_PORT, 6379),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  clicksQueue: {
    name: process.env.CLICKS_QUEUE_NAME ?? 'clicks-ingestion',
    workerConcurrency: toInt(process.env.CLICKS_WORKER_CONCURRENCY, 8),
  },
});
