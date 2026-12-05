import { Column, Entity, OneToMany } from 'typeorm';
import { ElementoProyecto } from './ElementoProyecto';
import { RequisitoSoftware } from './RequisitoSoftware';

@Entity('modulos')
export class Modulo extends ElementoProyecto {
  @Column({ type: 'integer' })
  costo!: number;

  @Column({ type: 'varchar' })
  prioridad!: string;

  @OneToMany(() => RequisitoSoftware, (rs) => rs.modulo)
  requisitosSoftware!: RequisitoSoftware[];
}
