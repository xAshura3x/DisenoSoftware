import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  type Relation,
} from 'typeorm';
import { Proyecto } from './Proyecto';
import { Rol } from './Rol';
import { Usuario } from './Usuario';

export type Permiso = 'LECTURA' | 'COMENTARIO' | 'EDITOR';
export const PERMISOS: Permiso[] = ['LECTURA', 'COMENTARIO', 'EDITOR'];

@Entity('participaciones')
@Unique(['proyecto', 'usuario'])
export class ParticipacionProyecto {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @CreateDateColumn()
  fechaIngreso!: Date;

  @Column({ type: 'varchar', default: 'LECTURA' })
  permiso!: Permiso;

  @ManyToOne(() => Proyecto, (p) => p.participantes, { nullable: false, onDelete: 'CASCADE' })
  proyecto!: Relation<Proyecto>;

  @ManyToOne(() => Usuario, (u) => u.participaciones, { nullable: false, onDelete: 'CASCADE' })
  usuario!: Relation<Usuario>;

  @ManyToMany(() => Rol)
  @JoinTable({ name: 'participacion_roles' })
  roles!: Rol[];
}
