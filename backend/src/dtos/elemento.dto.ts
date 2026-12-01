import type { CasoPrueba, EstadoCasoPrueba } from '../data/entidades/CasoPrueba';
import type { Modulo } from '../data/entidades/Modulo';
import type {
  EstadoRequisito,
  PrioridadRequisito,
  Requisito,
  TipoRequisito,
} from '../data/entidades/Requisito';

export interface ModuloEntradaDTO {
  nombre?: string;
  descripcion?: string | null;
}

export interface RequisitoEntradaDTO {
  nombre?: string;
  descripcion?: string | null;
  tipo?: TipoRequisito;
  prioridad?: PrioridadRequisito;
  estado?: EstadoRequisito;
  idModulo?: string | null;
}

export interface CasoPruebaEntradaDTO {
  nombre?: string;
  descripcion?: string | null;
  resultadoEsperado?: string | null;
  estado?: EstadoCasoPrueba;
  idRequisito?: string | null;
}

export interface ReferenciaDTO {
  id: string;
  codigo: string;
  nombre: string;
}

export interface ModuloDTO extends ReferenciaDTO {
  descripcion: string | null;
}

export interface RequisitoDTO extends ReferenciaDTO {
  descripcion: string | null;
  tipo: TipoRequisito;
  prioridad: PrioridadRequisito;
  estado: EstadoRequisito;
  modulo: ReferenciaDTO | null;
}

export interface CasoPruebaDTO extends ReferenciaDTO {
  descripcion: string | null;
  resultadoEsperado: string | null;
  estado: EstadoCasoPrueba;
  requisito: ReferenciaDTO | null;
}

const aReferencia = (e: { id: string; codigo: string; nombre: string }): ReferenciaDTO => ({
  id: e.id,
  codigo: e.codigo,
  nombre: e.nombre,
});

export const aModuloDTO = (m: Modulo): ModuloDTO => ({
  ...aReferencia(m),
  descripcion: m.descripcion ?? null,
});

export const aRequisitoDTO = (r: Requisito): RequisitoDTO => ({
  ...aReferencia(r),
  descripcion: r.descripcion ?? null,
  tipo: r.tipo,
  prioridad: r.prioridad,
  estado: r.estado,
  modulo: r.modulo ? aReferencia(r.modulo) : null,
});

export const aCasoPruebaDTO = (c: CasoPrueba): CasoPruebaDTO => ({
  ...aReferencia(c),
  descripcion: c.descripcion ?? null,
  resultadoEsperado: c.resultadoEsperado ?? null,
  estado: c.estado,
  requisito: c.requisito ? aReferencia(c.requisito) : null,
});
