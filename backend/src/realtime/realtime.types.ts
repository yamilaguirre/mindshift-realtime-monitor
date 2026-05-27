export interface MetricsUpdatePayload {
  bucketDate: string;
  totalClicks: number;
  topPatients: Array<{
    patientId: string;
    clickCount: number;
  }>;
  emittedAt: string;
}

export const REALTIME_EVENTS = {
  METRICS_UPDATE: 'metrics:update',
} as const;
