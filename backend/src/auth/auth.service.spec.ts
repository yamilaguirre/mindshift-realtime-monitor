import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const buildService = (overrides?: {
    patient?: { id: string; email: string; fullName: string; passwordHash: string } | null;
  }) => {
    const patientsService = {
      findByEmailWithPassword: jest.fn().mockResolvedValue(overrides?.patient ?? null),
    } as any;
    const jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed.jwt.token'),
    } as unknown as JwtService;
    return { service: new AuthService(patientsService, jwtService), patientsService };
  };

  it('throws when patient does not exist', async () => {
    const { service } = buildService({ patient: null });
    await expect(service.login('nobody@x.com', 'pass12345')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('throws when password does not match', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 10);
    const { service } = buildService({
      patient: { id: 'id-1', email: 'p@x.com', fullName: 'P', passwordHash },
    });
    await expect(service.login('p@x.com', 'wrong-password')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('returns accessToken and patient payload on success', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 10);
    const { service } = buildService({
      patient: { id: 'id-1', email: 'p@x.com', fullName: 'P', passwordHash },
    });
    const result = await service.login('p@x.com', 'correct-password');
    expect(result.accessToken).toBe('signed.jwt.token');
    expect(result.patient).toEqual({ id: 'id-1', email: 'p@x.com', fullName: 'P' });
  });
});
