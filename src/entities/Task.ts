import {
   Entity,
   PrimaryGeneratedColumn,
   Column,
   CreateDateColumn,
   UpdateDateColumn,
   Index,
   ManyToOne,
   JoinColumn,
} from 'typeorm';
import { User } from './User';

@Entity('tasks')
@Index(['userId'])
export class Task {
   @PrimaryGeneratedColumn()
   id: number;

   @Column({ length: 150 })
   title: string;

   @Column({ type: 'text', nullable: true })
   description: string | null;

   @Column({ type: 'varchar', length: 10, default: 'medium' })
   priority: 'low' | 'medium' | 'high';

   @Column({ type: 'varchar', length: 10, default: 'pending' })
   status: 'pending' | 'done';

   @Column({ type: 'date', nullable: true })
   dueDate: string | null;

   // false = "Disabled" in the Tasks page
   @Column({ default: true })
   isActive: boolean;

   // The user who owns this task
   @Column()
   userId: number;

   @ManyToOne(() => User, { onDelete: 'CASCADE' })
   @JoinColumn({ name: 'userId' })
   user: User;

   @CreateDateColumn()
   createdAt: Date;

   @UpdateDateColumn()
   updatedAt: Date;
}