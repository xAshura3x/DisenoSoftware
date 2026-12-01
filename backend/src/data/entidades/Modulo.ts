import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Proyecto } from './Proyecto';

@Entity('modulos')
@Unique(['proyecto', 'codigo'])
export class Modulo {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  codigo!: string;

  @Column({ type: 'varchar' })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion?: string | null;

  @CreateDateColumn()
  fechaCreacion!: Date;

  @ManyToOne(() => Proyecto, { nullable: false, onDelete: 'CASCADE' })
  proyecto!: Relation<Proyecto>;
}
