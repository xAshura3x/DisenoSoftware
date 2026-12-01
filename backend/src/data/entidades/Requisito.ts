import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Modulo } from './Modulo';
import { Proyecto } from './Proyecto';

export type TipoRequisito = 'FUNCIONAL' | 'NO_FUNCIONAL';
export type PrioridadRequisito = 'ALTA' | 'MEDIA' | 'BAJA';
export type EstadoRequisito = 'BORRADOR' | 'EN_REVISION' | 'APROBADO';

export const TIPOS_REQUISITO: TipoRequisito[] = ['FUNCIONAL', 'NO_FUNCIONAL'];
export const PRIORIDADES_REQUISITO: PrioridadRequisito[] = ['ALTA', 'MEDIA', 'BAJA'];
export const ESTADOS_REQUISITO: EstadoRequisito[] = ['BORRADOR', 'EN_REVISION', 'APROBADO'];

@Entity('requisitos')
@Unique(['proyecto', 'codigo'])
export class Requisito {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  codigo!: string;

  @Column({ type: 'varchar' })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion?: string | null;

  @Column({ type: 'varchar', default: 'FUNCIONAL' })
  tipo!: TipoRequisito;

  @Column({ type: 'varchar', default: 'MEDIA' })
  prioridad!: PrioridadRequisito;

  @Column({ type: 'varchar', default: 'BORRADOR' })
  estado!: EstadoRequisito;

  @CreateDateColumn()
  fechaCreacion!: Date;

  @ManyToOne(() => Proyecto, { nullable: false, onDelete: 'CASCADE' })
  proyecto!: Relation<Proyecto>;

  @ManyToOne(() => Modulo, { nullable: true, onDelete: 'SET NULL' })
  modulo?: Relation<Modulo> | null;
}
