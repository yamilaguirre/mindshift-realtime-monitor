import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PatientsService } from '../patients/patients.service';
import type { JwtPayload } from './jwt.strategy';

export interface LoginResult {
  accessToken: string;
  patient: {
    id: string;
    email: string;
    fullName: string;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly patientsService: PatientsService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string): Promise<LoginResult> {
    const patient = await this.patientsService.findByEmailWithPassword(email);
    if (!patient) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const isValid = await bcrypt.compare(password, patient.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const payload: JwtPayload = { sub: patient.id, email: patient.email };
    const accessToken = await this.jwtService.signAsync(payload);
    return {
      accessToken,
      patient: {
        id: patient.id,
        email: patient.email,
        fullName: patient.fullName,
      },
    };
  }
}
