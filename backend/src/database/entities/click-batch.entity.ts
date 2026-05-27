import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('click_batches')
@Index('UQ_click_batches_patient_local', ['patientId', 'localBatchId'], {
  unique: true,
})
export class ClickBatch {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ type: 'uuid' })
  patientId!: string;

  @Column({ type: 'varchar', length: 80 })
  localBatchId!: string;

  @Column({ type: 'int' })
  clickCount!: number;

  @Column({ type: 'timestamptz' })
  firstClickAt!: Date;

  @Column({ type: 'timestamptz' })
  lastClickAt!: Date;

  @Index()
  @Column({ type: 'date' })
  bucketDate!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  receivedAt!: Date;
}
