import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('returns ok status with service name and timestamp', () => {
    const controller = new HealthController();
    const result = controller.check();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('mindshift-backend');
    expect(typeof result.timestamp).toBe('string');
    expect(() => new Date(result.timestamp)).not.toThrow();
  });
});
