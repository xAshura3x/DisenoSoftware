import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToMany } from 'typeorm';
import { Proyecto } from './Proyecto';
import { Usuario } from './Usuario';

@Entity('cursos')
export class Curso {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120 })
  nombre!: string;

  @Column({ type: 'varchar', length: 20 })
  semestre!: string;

  @OneToMany(() => Proyecto, (proyecto) => proyecto.curso)
  proyectos!: Proyecto[];

  @ManyToMany(() => Usuario, (usuario) => usuario.cursos)
  usuarios!: Usuario[];
}
