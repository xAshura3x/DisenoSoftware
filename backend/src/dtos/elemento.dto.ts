import type { CasoPrueba, EstadoCasoPrueba } from '../data/entidades/CasoPrueba';
import type { Hito } from '../data/entidades/Hito';
import type { Modulo } from '../data/entidades/Modulo';
import type { RequisitoUsuario } from '../data/entidades/RequisitoUsuario';
import type { TipoUsuario } from '../data/entidades/TipoUsuario';
import type { Alarma } from '../servicios/alarmas/Alarma';
import type {
  EstadoRequisitoSoftware,
  PrioridadRequisitoSoftware,
  RequisitoSoftware,
  TipoRequisitoSoftware,
} from '../data/entidades/RequisitoSoftware';

export interface ModuloEntradaDTO {
  nombre?: string;
  descripcion?: string | null;
}

export interface HitoEntradaDTO {
  nombre?: string;
  descripcion?: string | null;
  fechaInicio?: string;
  fechaFin?: string;
  estado?: string;
}

export interface TipoUsuarioEntradaDTO {
  nombre?: string;
  descripcion?: string | null;
  cantidad?: number;
  muestraUsuarios?: string;
}

export interface RequisitoEntradaDTO {
  nombre?: string;
  descripcion?: string | null;
  fuente?: string;
  costo?: number;
  estabilidad?: string;
  tipo?: TipoRequisitoSoftware;
  prioridad?: PrioridadRequisitoSoftware;
  estado?: EstadoRequisitoSoftware;
  idHito?: string | null;
  idModulo?: string | null;
}

export interface RequisitoUsuarioEntradaDTO extends RequisitoEntradaDTO {
  idTiposUsuario?: string[];
}

export interface CasoPruebaEntradaDTO {
  nombre?: string;
  descripcion?: string | null;
  resultadoEsperado?: string | null;
  resultadoAceptable?: string;
  resultadoOptimo?: string;
  estado?: EstadoCasoPrueba;
  idRequisito?: string | null;
  idTiposUsuario?: string[];
}

export interface ReferenciaDTO {
  id: string;
  codigo: string;
  nombre: string;
}

export interface ModuloDTO extends ReferenciaDTO {
  descripcion: string | null;
}

export interface HitoDTO extends ReferenciaDTO {
  descripcion: string | null;
  fechaInicio: string;
  fechaFin: string;
  estado: string;
}

export interface TipoUsuarioDTO extends ReferenciaDTO {
  descripcion: string | null;
  cantidad: number;
  muestraUsuarios: string;
}

export interface RequisitoDTO extends ReferenciaDTO {
  alarmas: Alarma[];
  descripcion: string | null;
  fuente: string;
  costo: number;
  estabilidad: string;
  tipo: TipoRequisitoSoftware;
  prioridad: PrioridadRequisitoSoftware;
  estado: EstadoRequisitoSoftware;
  hito: ReferenciaDTO | null;
  modulo: ReferenciaDTO | null;
}

export interface RequisitoUsuarioDTO extends ReferenciaDTO {
  descripcion: string | null;
  fuente: string;
  costo: number;
  estabilidad: string;
  tipo: string;
  prioridad: string;
  estado: string;
  hito: ReferenciaDTO | null;
  tiposUsuario: ReferenciaDTO[];
}

export interface CasoPruebaDTO extends ReferenciaDTO {
  descripcion: string | null;
  resultadoEsperado: string | null;
  resultadoAceptable: string;
  resultadoOptimo: string;
  estado: string;
  requisito: ReferenciaDTO | null;
  tiposUsuario: ReferenciaDTO[];
}

type EntidadReferenciable = { id: string; nombre: string } & (
  | { codigo: string }
  | { identificador: string }
);

const aReferencia = (e: EntidadReferenciable): ReferenciaDTO => ({
  id: e.id,
  codigo: 'codigo' in e ? e.codigo : e.identificador,
  nombre: e.nombre,
});

export const aModuloDTO = (m: Modulo): ModuloDTO => ({
  ...aReferencia(m),
  descripcion: m.descripcion || null,
});

const fechaDTO = (fecha: Date | string): string =>
  (fecha instanceof Date ? fecha.toISOString() : fecha).slice(0, 10);

export const aHitoDTO = (h: Hito): HitoDTO => ({
  ...aReferencia(h),
  descripcion: h.descripcion || null,
  fechaInicio: fechaDTO(h.fechaInicio),
  fechaFin: fechaDTO(h.fechaFin),
  estado: h.estado,
});

export const aTipoUsuarioDTO = (tipo: TipoUsuario): TipoUsuarioDTO => ({
  ...aReferencia(tipo),
  descripcion: tipo.descripcion || null,
  cantidad: tipo.cantidad,
  muestraUsuarios: tipo.muestraUsuarios,
});

export const aRequisitoDTO = (r: RequisitoSoftware, alarmas: Alarma[] = []): RequisitoDTO => ({
  ...aReferencia(r),
  alarmas,
  descripcion: r.descripcion || null,
  fuente: r.fuente,
  costo: r.costo,
  estabilidad: r.estabilidad,
  tipo: r.tipo,
  prioridad: r.prioridad,
  estado: r.estado,
  hito: r.hito ? aReferencia(r.hito) : null,
  modulo: r.modulo ? aReferencia(r.modulo) : null,
});

export const aRequisitoUsuarioDTO = (r: RequisitoUsuario): RequisitoUsuarioDTO => ({
  ...aReferencia(r),
  descripcion: r.descripcion || null,
  fuente: r.fuente,
  costo: r.costo,
  estabilidad: r.estabilidad,
  tipo: r.tipo,
  prioridad: r.prioridad,
  estado: r.estado,
  hito: r.hito ? aReferencia(r.hito) : null,
  tiposUsuario: (r.tiposUsuario ?? []).map(aReferencia),
});

export const aCasoPruebaDTO = (c: CasoPrueba): CasoPruebaDTO => ({
  ...aReferencia(c),
  descripcion: c.descripcion || null,
  resultadoEsperado: c.resultadoEsperado ?? null,
  resultadoAceptable: c.resultadoAceptable,
  resultadoOptimo: c.resultadoOptimo,
  estado: c.estado,
  requisito: c.requisitoSoftware ? aReferencia(c.requisitoSoftware) : null,
  tiposUsuario: (c.tiposUsuario ?? []).map(aReferencia),
});
