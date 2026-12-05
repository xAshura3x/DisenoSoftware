import { Entity, Column } from 'typeorm';
import { ElementoProyecto } from './ElementoProyecto';

@Entity('hitos')
export class Hito extends ElementoProyecto {
  @Column({ type: 'date', name: 'fecha_inicio' })
  fechaInicio!: Date;

  @Column({ type: 'date', name: 'fecha_fin' })
  fechaFin!: Date;

  @Column({ type: 'varchar', length: 50, default: 'Activo' })
  estado!: string;
}
