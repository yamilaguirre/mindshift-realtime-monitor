import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Patient } from '../database/entities';

export interface CreatePatientInput {
  email: string;
  fullName: string;
  password: string;
}

@Injectable()
export class PatientsService {
  constructor(
    @InjectRepository(Patient)
    private readonly patientsRepo: Repository<Patient>,
  ) {}

  async create(input: CreatePatientInput): Promise<Patient> {
    const existing = await this.patientsRepo.findOne({ where: { email: input.email } });
    if (existing) {
      throw new ConflictException('A patient with that email already exists');
    }
    const passwordHash = await bcrypt.hash(input.password, 10);
    const patient = this.patientsRepo.create({
      email: input.email.toLowerCase(),
      fullName: input.fullName,
      passwordHash,
    });
    return this.patientsRepo.save(patient);
  }

  async findById(id: string): Promise<Patient> {
    const patient = await this.patientsRepo.findOne({ where: { id } });
    if (!patient) throw new NotFoundException('Patient not found');
    return patient;
  }

  findByEmailWithPassword(email: string) {
    return this.patientsRepo
      .createQueryBuilder('p')
      .addSelect('p.passwordHash')
      .where('p.email = :email', { email: email.toLowerCase() })
      .getOne();
  }

  findAll(): Promise<Patient[]> {
    return this.patientsRepo.find({ order: { createdAt: 'DESC' }, take: 100 });
  }

  findManyByIds(ids: string[]): Promise<Patient[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.patientsRepo.createQueryBuilder('p').where('p.id IN (:...ids)', { ids }).getMany();
  }
}
