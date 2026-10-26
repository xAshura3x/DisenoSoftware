import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { ParticipacionProyecto } from './ParticipacionProyecto';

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
}
