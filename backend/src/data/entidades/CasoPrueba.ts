import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne } from 'typeorm';
import { ElementoProyecto } from './ElementoProyecto';
import { RequisitoSoftware } from './RequisitoSoftware';
import { TipoUsuario } from './TipoUsuario';

export type EstadoCasoPrueba = 'PENDIENTE' | 'EXITOSO' | 'FALLIDO';
export const ESTADOS_CASO_PRUEBA: EstadoCasoPrueba[] = ['PENDIENTE', 'EXITOSO', 'FALLIDO'];

@Entity('casos_prueba')
export class CasoPrueba extends ElementoProyecto {
  @Column({ type: 'varchar' })
  resultadoAceptable!: string;

  @Column({ type: 'varchar' })
  resultadoOptimo!: string;

  @Column({ type: 'varchar' })
  estado!: string;

  @Column({ type: 'text', nullable: true })
  resultadoEsperado?: string | null;

  @ManyToOne(() => RequisitoSoftware, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'id_requisito_software' })
  requisitoSoftware?: RequisitoSoftware | null;

  @ManyToMany(() => TipoUsuario)
  @JoinTable({
    name: 'casos_prueba_tipos_usuario',
    joinColumn: { name: 'id_caso_prueba' },
    inverseJoinColumn: { name: 'id_tipo_usuario' },
  })
  tiposUsuario!: TipoUsuario[];

}
