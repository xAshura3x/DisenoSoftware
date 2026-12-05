import { Entity, Column, ManyToOne, ManyToMany, JoinTable, JoinColumn } from 'typeorm';
import { ElementoProyecto } from './ElementoProyecto';
import { Hito } from './Hito';
import { Modulo } from './Modulo';
import { RequisitoUsuario } from './RequisitoUsuario';
import { TipoUsuario } from './TipoUsuario';

export type TipoRequisitoSoftware = 'FUNCIONAL' | 'NO_FUNCIONAL';
export type PrioridadRequisitoSoftware = 'ALTA' | 'MEDIA' | 'BAJA';
export type EstadoRequisitoSoftware =
  | 'BORRADOR'
  | 'EN_REVISION'
  | 'APROBADO'
  | 'EN_PROGRESO'
  | 'COMPLETADO';

export const TIPOS_REQUISITO_SOFTWARE: TipoRequisitoSoftware[] = ['FUNCIONAL', 'NO_FUNCIONAL'];
export const PRIORIDADES_REQUISITO_SOFTWARE: PrioridadRequisitoSoftware[] = ['ALTA', 'MEDIA', 'BAJA'];
export const ESTADOS_REQUISITO_SOFTWARE: EstadoRequisitoSoftware[] = [
  'BORRADOR',
  'EN_REVISION',
  'APROBADO',
  'EN_PROGRESO',
  'COMPLETADO',
];

@Entity('requisitos_software')
export class RequisitoSoftware extends ElementoProyecto {
  @Column({ type: 'varchar', length: 100 })
  fuente!: string;

  @Column({ type: 'int', default: 0 })
  costo!: number;

  @Column({ type: 'varchar', length: 50 })
  estabilidad!: string;

  @Column({ type: 'varchar', length: 50 })
  prioridad!: PrioridadRequisitoSoftware;

  @Column({ type: 'varchar', length: 50 })
  estado!: EstadoRequisitoSoftware;

  @Column({ type: 'varchar', length: 50 })
  tipo!: TipoRequisitoSoftware;

  @ManyToOne(() => Hito, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'id_hito' })
  hito?: Hito | null;

  @ManyToOne(() => Modulo, (modulo) => modulo.requisitosSoftware, { nullable: true })
  @JoinColumn({ name: 'id_modulo' })
  modulo?: Modulo | null;

  @ManyToMany(() => RequisitoUsuario)
  @JoinTable({
    name: 'req_software_req_usuario',
    joinColumn: { name: 'id_requisito_software' },
    inverseJoinColumn: { name: 'id_requisito_usuario' },
  })
  requisitosUsuario!: RequisitoUsuario[];

  @ManyToMany(() => TipoUsuario)
  @JoinTable({
    name: 'req_software_tipos_usuario',
    joinColumn: { name: 'id_requisito_software' },
    inverseJoinColumn: { name: 'id_tipo_usuario' },
  })
  tiposUsuario!: TipoUsuario[];
}