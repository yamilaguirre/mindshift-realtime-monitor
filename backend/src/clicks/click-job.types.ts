export const CLICK_BATCH_JOB = 'process-click-batch';

export interface ClickBatchJobPayload {
  patientId: string;
  localBatchId: string;
  clickCount: number;
  firstClickAt: string;
  lastClickAt: string;
  bucketDate: string;
}
