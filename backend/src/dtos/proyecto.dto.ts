import type { ParticipacionProyecto, Permiso } from '../data/entidades/ParticipacionProyecto';
import type { Proyecto } from '../data/entidades/Proyecto';
import { ROL_JEFE_PROYECTO, type Rol } from '../data/entidades/Rol';

export interface ProyectoDTO {
  nombre: string;
  descripcion?: string;
}

export interface AsignarIntegranteDTO {
  idUsuario: string;
  idsRoles: string[];
  permiso?: Permiso;
}

export interface ProyectoResumenDTO {
  id: string;
  nombre: string;
  descripcion: string | null;
  lider: string | null;
  totalIntegrantes: number;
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
