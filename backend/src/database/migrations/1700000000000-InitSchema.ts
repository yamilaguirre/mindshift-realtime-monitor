import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitSchema1700000000000 implements MigrationInterface {
  name = 'InitSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    await queryRunner.query(`
      CREATE TABLE "patients" (
        "id"           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "email"        varchar(120) NOT NULL,
        "fullName"     varchar(120) NOT NULL,
        "passwordHash" varchar(255) NOT NULL,
        "createdAt"    timestamptz  NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_patients_email" ON "patients" ("email")`);

    await queryRunner.query(`
      CREATE TABLE "click_batches" (
        "id"            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "patientId"     uuid         NOT NULL,
        "localBatchId"  varchar(80)  NOT NULL,
        "clickCount"    integer      NOT NULL,
        "firstClickAt"  timestamptz  NOT NULL,
        "lastClickAt"   timestamptz  NOT NULL,
        "bucketDate"    date         NOT NULL,
        "receivedAt"    timestamptz  NOT NULL DEFAULT now(),
        CONSTRAINT "FK_click_batches_patient"
          FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_click_batches_patient" ON "click_batches" ("patientId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_click_batches_bucket" ON "click_batches" ("bucketDate")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_click_batches_patient_local"
       ON "click_batches" ("patientId", "localBatchId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "daily_stats" (
        "id"          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "patientId"   uuid        NOT NULL,
        "bucketDate"  date        NOT NULL,
        "clickCount"  bigint      NOT NULL DEFAULT 0,
        "updatedAt"   timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "FK_daily_stats_patient"
          FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_daily_stats_patient" ON "daily_stats" ("patientId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_daily_stats_bucket" ON "daily_stats" ("bucketDate")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_daily_stats_patient_day"
       ON "daily_stats" ("patientId", "bucketDate")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "daily_stats"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "click_batches"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "patients"`);
  }
}
