import type { ParticipacionProyecto, Permiso } from '../data/entidades/ParticipacionProyecto';
import type { FaseProyecto, Proyecto } from '../data/entidades/Proyecto';
import { ROL_JEFE_PROYECTO, type Rol } from '../data/entidades/Rol';

export interface ProyectoDTO {
  nombre: string;
  descripcion?: string | null;
  idCurso?: string;
  faseActual?: FaseProyecto;
}

export interface ActualizarProyectoDTO {
  nombre?: string;
  descripcion?: string | null;
  idCurso?: string;
  faseActual?: FaseProyecto;
}

export interface RolesIntegranteDTO {
  idsRoles: string[];
  permiso?: Permiso;
}

export interface AsignarIntegranteDTO extends RolesIntegranteDTO {
  idUsuario: string;
}

export interface ProyectoResumenDTO {
  id: string;
  nombre: string;
  descripcion: string | null;
  lider: string | null;
  totalIntegrantes: number;
  curso: { id: string; nombre: string; semestre: string } | null;
  faseActual: FaseProyecto;
}

export interface IntegranteDTO {
  id: string;
  usuario: { id: string; nombre: string; correo: string };
  roles: { id: string; nombre: string }[];
  permiso: Permiso;
  fechaIngreso: Date;
}

export function aProyectoResumenDTO(p: Proyecto): ProyectoResumenDTO {
  const lider = p.participantes?.find((x) => x.roles?.some((r) => r.nombre === ROL_JEFE_PROYECTO));
  return {
    id: p.id,
    nombre: p.nombre,
    descripcion: p.descripcion ?? null,
    lider: lider?.usuario.nombre ?? null,
    totalIntegrantes: p.participantes?.length ?? 0,
    curso: p.curso
      ? { id: p.curso.id, nombre: p.curso.nombre, semestre: p.curso.semestre }
      : null,
    faseActual: p.faseActual,
  };
}

export function aIntegranteDTO(p: ParticipacionProyecto): IntegranteDTO {
  return {
    id: p.id,
    usuario: { id: p.usuario.id, nombre: p.usuario.nombre, correo: p.usuario.correo },
    roles: p.roles.map((r) => ({ id: r.id, nombre: r.nombre })),
    permiso: p.permiso,
    fechaIngreso: p.fechaIngreso,
  };
}

export function aRolDTO(r: Rol) {
  return { id: r.id, nombre: r.nombre, descripcion: r.descripcion ?? null };
}
