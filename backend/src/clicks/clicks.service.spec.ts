import { BadRequestException } from '@nestjs/common';
import { ClicksService } from './clicks.service';

describe('ClicksService', () => {
  const buildService = () => {
    const addBulk = jest
      .fn()
      .mockImplementation((jobs: unknown[]) =>
        Promise.resolve(jobs.map((_, idx) => ({ id: `job-${idx}` }))),
      );
    const queue = { addBulk } as unknown as Parameters<
      typeof ClicksService.prototype.enqueueBatches
    >[0] extends never
      ? never
      : ConstructorParameters<typeof ClicksService>[0];
    const service = new ClicksService(queue as never);
    return { service, addBulk };
  };

  it('rejects when last timestamp is before first', async () => {
    const { service } = buildService();
    await expect(
      service.enqueueBatches('p1', [
        {
          localBatchId: 'local-1234',
          clickCount: 5,
          firstClickAt: '2026-05-26T10:00:00.000Z',
          lastClickAt: '2026-05-26T09:00:00.000Z',
        },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('enqueues a job per batch with composite id and bucketDate', async () => {
    const { service, addBulk } = buildService();
    const result = await service.enqueueBatches('patient-1', [
      {
        localBatchId: 'local-abcd1234',
        clickCount: 12,
        firstClickAt: '2026-05-26T09:00:00.000Z',
        lastClickAt: '2026-05-26T09:05:00.000Z',
      },
    ]);
    expect(result.accepted).toBe(1);
    expect(addBulk).toHaveBeenCalledTimes(1);
    const enqueued = (
      addBulk.mock.calls[0][0] as Array<{
        data: { bucketDate: string; patientId: string };
        opts: { jobId: string };
      }>
    )[0];
    expect(enqueued.data.bucketDate).toBe('2026-05-26');
    expect(enqueued.data.patientId).toBe('patient-1');
    expect(enqueued.opts.jobId).toBe('patient-1--local-abcd1234');
  });
});
