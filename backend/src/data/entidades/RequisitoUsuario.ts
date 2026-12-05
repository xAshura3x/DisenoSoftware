import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne } from 'typeorm';
import { ElementoProyecto } from './ElementoProyecto';
import { Hito } from './Hito';
import { TipoUsuario } from './TipoUsuario';

@Entity('requisitos_usuario')
export class RequisitoUsuario extends ElementoProyecto {
  @Column({ type: 'varchar', length: 100 })
  fuente!: string;

  @Column({ type: 'int', default: 0 })
  costo!: number;

  @Column({ type: 'varchar', length: 50 })
  estabilidad!: string;

  @Column({ type: 'varchar', length: 50 })
  prioridad!: string;

  @Column({ type: 'varchar', length: 50 })
  estado!: string;

  @Column({ type: 'varchar', length: 50 })
  tipo!: string;

  @ManyToOne(() => Hito, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'id_hito' })
  hito?: Hito | null;

  @ManyToMany(() => TipoUsuario)
  @JoinTable({
    name: 'req_usuario_tipos_usuario',
    joinColumn: { name: 'id_requisito_usuario' },
    inverseJoinColumn: { name: 'id_tipo_usuario' },
  })
  tiposUsuario!: TipoUsuario[];
}
