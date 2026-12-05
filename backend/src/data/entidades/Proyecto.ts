import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { ParticipacionProyecto } from './ParticipacionProyecto';
import { Curso } from './Curso';
import { Hito } from './Hito';
import { Modulo } from './Modulo';
import { RequisitoUsuario } from './RequisitoUsuario';
import { RequisitoSoftware } from './RequisitoSoftware';
import { CasoPrueba } from './CasoPrueba';
import { TipoUsuario } from './TipoUsuario';

export const FASES_PROYECTO = [
  'Definición',
  'Especificación',
  'Diseño',
  'Construcción',
  'Pruebas',
  'Despliegue',
  'Cierre',
] as const;

export type FaseProyecto = (typeof FASES_PROYECTO)[number];

export function esFaseProyecto(valor: unknown): valor is FaseProyecto {
  return typeof valor === 'string' && FASES_PROYECTO.some((fase) => fase === valor);
}

@Entity('proyectos')
export class Proyecto {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  nombre!: string;

  @Column({ type: 'text', nullable: true })
  descripcion?: string | null;

  @Column({ name: 'fase_actual', type: 'varchar', length: 50, default: 'Definición' })
  faseActual!: FaseProyecto;

  @CreateDateColumn()
  fechaCreacion!: Date;

  @ManyToOne(() => Curso, (curso) => curso.proyectos, { nullable: false })
  @JoinColumn({ name: 'id_curso' })
  curso!: Relation<Curso>;

  @OneToMany(() => ParticipacionProyecto, (p) => p.proyecto)
  participantes!: Relation<ParticipacionProyecto[]>;

  @OneToMany(() => Hito, (h) => h.proyecto)
  hitos!: Relation<Hito[]>;

  @OneToMany(() => Modulo, (m) => m.proyecto)
  modulos!: Relation<Modulo[]>;

  @OneToMany(() => RequisitoUsuario, (ru) => ru.proyecto)
  requisitosUsuario!: Relation<RequisitoUsuario[]>;

  @OneToMany(() => RequisitoSoftware, (rs) => rs.proyecto)
  requisitosSoftware!: Relation<RequisitoSoftware[]>;

  @OneToMany(() => CasoPrueba, (cp) => cp.proyecto)
  casosPrueba!: Relation<CasoPrueba[]>;

  @OneToMany(() => TipoUsuario, (tu) => tu.proyecto)
  tiposUsuario!: Relation<TipoUsuario[]>;
}
