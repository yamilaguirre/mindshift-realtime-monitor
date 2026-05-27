import * as bcrypt from 'bcryptjs';
import { AppDataSource } from '../data-source';
import { Patient } from '../entities';

interface SeedPatient {
  email: string;
  fullName: string;
  password: string;
}

const DEMO_PATIENTS: SeedPatient[] = [
  { email: 'patient1@mindshift.local', fullName: 'Patient One', password: 'mindshift123' },
  { email: 'patient2@mindshift.local', fullName: 'Patient Two', password: 'mindshift123' },
  { email: 'patient3@mindshift.local', fullName: 'Patient Three', password: 'mindshift123' },
];

async function main() {
  await AppDataSource.initialize();
  const repo = AppDataSource.getRepository(Patient);

  for (const seed of DEMO_PATIENTS) {
    const existing = await repo.findOne({ where: { email: seed.email } });
    if (existing) {
      // eslint-disable-next-line no-console
      console.log(`skip: ${seed.email} already exists`);
      continue;
    }
    const passwordHash = await bcrypt.hash(seed.password, 10);
    await repo.save(repo.create({ email: seed.email, fullName: seed.fullName, passwordHash }));
    // eslint-disable-next-line no-console
    console.log(`created: ${seed.email}`);
  }

  await AppDataSource.destroy();
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});
