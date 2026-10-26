import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const ROL_JEFE_PROYECTO = 'Jefe de proyecto';

export const ROLES_PROYECTO: { nombre: string; descripcion: string }[] = [
  { nombre: ROL_JEFE_PROYECTO, descripcion: 'Coordina el proyecto y asigna tareas' },
  { nombre: 'Analista', descripcion: 'Define y especifica los requisitos' },
  { nombre: 'Diseñador', descripcion: 'Diseña la arquitectura y las interfaces' },
  { nombre: 'Implementador', descripcion: 'Implementa el diseño del sistema' },
  { nombre: 'Tester', descripcion: 'Define y ejecuta los casos de prueba' },
];

@Entity('roles')
export class Rol {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', unique: true })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion?: string | null;
}
