import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { ParticipacionProyecto } from './ParticipacionProyecto';
import { Curso } from './Curso';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  nombre!: string;

  @Column({ type: 'varchar', unique: true })
  correo!: string;

  @Column({ type: 'varchar', select: false })
  contrasenaHash!: string;

  @Column({ type: 'boolean', default: false })
  esAdministrador!: boolean;

  @CreateDateColumn()
  fechaCreacion!: Date;

  @OneToMany(() => ParticipacionProyecto, (p) => p.usuario)
  participaciones!: Relation<ParticipacionProyecto[]>;

  @ManyToMany(() => Curso, (curso) => curso.usuarios)
  @JoinTable({
    name: 'curso_usuarios',
    joinColumn: { name: 'id_usuario' },
    inverseJoinColumn: { name: 'id_curso' },
  })
  cursos!: Relation<Curso[]>;
}
