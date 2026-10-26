import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { ParticipacionProyecto } from './ParticipacionProyecto';

@Entity('proyectos')
export class Proyecto {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion?: string | null;

  @CreateDateColumn()
  fechaCreacion!: Date;

  @OneToMany(() => ParticipacionProyecto, (p) => p.proyecto)
  participantes!: Relation<ParticipacionProyecto[]>;

  // Más adelante: tareas, elementos, secciones de documento 
}
