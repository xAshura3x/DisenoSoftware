export type PrioridadRequisito = 'ALTA' | 'MEDIA' | 'BAJA'
export type TipoRequisito = 'FUNCIONAL' | 'NO_FUNCIONAL'
export type EstadoRequisito =
  | 'BORRADOR'
  | 'EN_REVISION'
  | 'APROBADO'
  | 'EN_PROGRESO'
  | 'COMPLETADO'
export type EstadoCasoPrueba = 'PENDIENTE' | 'EXITOSO' | 'FALLIDO'

export interface ReferenciaItem {
  id: string
  codigo: string
  nombre: string
}

export type TipoAlarma = 'REQUISITO_SIN_HITO' | 'REQUISITO_SIN_CASOS_PRUEBA'

export interface AlarmaItem {
  id: string
  idElemento: string
  tipo: TipoAlarma
  mensaje: string
}

export interface ModuloItem extends ReferenciaItem {
  descripcion: string | null
}

export interface HitoItem extends ReferenciaItem {
  descripcion: string | null
  fechaInicio: string
  fechaFin: string
  estado: string
}

export interface TipoUsuarioItem extends ReferenciaItem {
  descripcion: string | null
  cantidad: number
  muestraUsuarios: string
}

export interface RequisitoItem extends ReferenciaItem {
  alarmas: AlarmaItem[]
  descripcion: string | null
  fuente: string
  costo: number
  estabilidad: string
  tipo: TipoRequisito
  prioridad: PrioridadRequisito
  estado: EstadoRequisito
  hito: ReferenciaItem | null
  modulo: ReferenciaItem | null
}

export interface RequisitoUsuarioItem extends ReferenciaItem {
  descripcion: string | null
  fuente: string
  costo: number
  estabilidad: string
  tipo: string
  prioridad: string
  estado: string
  hito: ReferenciaItem | null
  tiposUsuario: ReferenciaItem[]
}

export interface CasoPruebaItem extends ReferenciaItem {
  descripcion: string | null
  resultadoEsperado: string | null
  resultadoAceptable: string
  resultadoOptimo: string
  estado: EstadoCasoPrueba
  requisito: ReferenciaItem | null
  tiposUsuario: ReferenciaItem[]
}

/** Recurso de la API: se usa tal cual en la URL (/api/proyectos/:id/<tipo>). */
export type TipoElemento =
  | 'requisitos'
  | 'requisitos-usuario'
  | 'modulos'
  | 'casos-prueba'
  | 'hitos'
  | 'tipos-usuario'

export interface ElementosProyectoResponse {
  proyecto: { id: string; nombre: string }
  puedeEditar: boolean
  permisos: Record<TipoElemento, PermisoElemento>
  requisitos: RequisitoItem[]
  requisitosUsuario: RequisitoUsuarioItem[]
  modulos: ModuloItem[]
  casosPrueba: CasoPruebaItem[]
  hitos: HitoItem[]
  tiposUsuario: TipoUsuarioItem[]
}

export interface PermisoElemento {
  crear: boolean
  editar: boolean
  eliminar: boolean
  camposEditables: string[] | null
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = result as { error?: string }
    throw new Error(error.error ?? 'No se pudo completar la operación.')
  }
  return result as T
}

const base = (idProyecto: string) => `/api/proyectos/${encodeURIComponent(idProyecto)}`

export function obtenerElementosApi(idProyecto: string): Promise<ElementosProyectoResponse> {
  return request<ElementosProyectoResponse>(`${base(idProyecto)}/elementos`)
}

export function crearElementoApi(
  idProyecto: string,
  tipo: TipoElemento,
  datos: Record<string, unknown>,
): Promise<unknown> {
  return request(`${base(idProyecto)}/${tipo}`, {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}

export function actualizarElementoApi(
  idProyecto: string,
  tipo: TipoElemento,
  idElemento: string,
  datos: Record<string, unknown>,
): Promise<unknown> {
  return request(`${base(idProyecto)}/${tipo}/${encodeURIComponent(idElemento)}`, {
    method: 'PUT',
    body: JSON.stringify(datos),
  })
}

export function eliminarElementoApi(
  idProyecto: string,
  tipo: TipoElemento,
  idElemento: string,
): Promise<void> {
  return request<void>(`${base(idProyecto)}/${tipo}/${encodeURIComponent(idElemento)}`, {
    method: 'DELETE',
  })
}
