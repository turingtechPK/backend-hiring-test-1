import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
} from 'typeorm';

export enum CallStatus {
    IN_PROGRESS = 'in_progress',
    FORWARDED = 'forwarded',
    VOICEMAIL = 'voicemail',
    COMPLETED = 'completed',
}

@Entity()
export class Call {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    from: string; // caller number

    @Column()
    to: string; // Twilio number

    @Column({ nullable: true })
    forwardedTo?: string;

    @Column({
        type: 'text',
        default: CallStatus.IN_PROGRESS,
    })
    status: CallStatus;

    @Column({ nullable: true })
    duration?: number; // seconds

    @Column({ nullable: true })
    voicemailUrl?: string;

    @CreateDateColumn()
    createdAt: Date;
}
