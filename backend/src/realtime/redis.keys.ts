export const RedisKeys = {
  globalCounter: (bucketDate: string): string => `mindshift:counter:${bucketDate}`,
  topRanking: (bucketDate: string): string => `mindshift:top:${bucketDate}`,
  patientCounter: (patientId: string, bucketDate: string): string =>
    `mindshift:patient:${patientId}:${bucketDate}`,
  channels: {
    metrics: 'mindshift:channel:metrics',
  },
} as const;

export const REDIS_TTL_DAYS = 14;
export const REDIS_TTL_SECONDS = REDIS_TTL_DAYS * 24 * 3600;
