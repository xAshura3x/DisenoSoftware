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
import { Requisito } from './Requisito';

export type EstadoCasoPrueba = 'PENDIENTE' | 'EXITOSO' | 'FALLIDO';
export const ESTADOS_CASO_PRUEBA: EstadoCasoPrueba[] = ['PENDIENTE', 'EXITOSO', 'FALLIDO'];

@Entity('casos_prueba')
@Unique(['proyecto', 'codigo'])
export class CasoPrueba {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  codigo!: string;

  @Column({ type: 'varchar' })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion?: string | null;

  @Column({ type: 'text', nullable: true })
  resultadoEsperado?: string | null;

  @Column({ type: 'varchar', default: 'PENDIENTE' })
  estado!: EstadoCasoPrueba;

  @CreateDateColumn()
  fechaCreacion!: Date;

  @ManyToOne(() => Proyecto, { nullable: false, onDelete: 'CASCADE' })
  proyecto!: Relation<Proyecto>;

  @ManyToOne(() => Requisito, { nullable: true, onDelete: 'SET NULL' })
  requisito?: Relation<Requisito> | null;
}
