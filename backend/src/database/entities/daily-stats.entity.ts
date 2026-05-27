import { Column, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('daily_stats')
@Index('UQ_daily_stats_patient_day', ['patientId', 'bucketDate'], { unique: true })
export class DailyStats {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  patientId!: string;

  @Index()
  @Column({ type: 'date' })
  bucketDate!: string;

  @Column({ type: 'bigint', default: 0 })
  clickCount!: string;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
