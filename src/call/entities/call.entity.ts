import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
export class Call {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  from: string;

  @Column()
  to: string;

  @Column()
  status: string;

  @Column()
  duration: number;

  @Column({ nullable: true })
  voicemailUrl: string;

  @Column()
  createdAt: Date;
}
