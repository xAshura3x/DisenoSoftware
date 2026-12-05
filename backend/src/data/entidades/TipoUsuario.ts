import { Column, Entity } from 'typeorm';
import { ElementoProyecto } from './ElementoProyecto';

@Entity('tipos_usuario')
export class TipoUsuario extends ElementoProyecto {
  @Column({ type: 'integer' })
  cantidad!: number;

  @Column({ type: 'varchar' })
  muestraUsuarios!: string;
}
