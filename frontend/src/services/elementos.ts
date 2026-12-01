export type PrioridadRequisito = 'ALTA' | 'MEDIA' | 'BAJA'
export type TipoRequisito = 'FUNCIONAL' | 'NO_FUNCIONAL'
export type EstadoRequisito = 'BORRADOR' | 'EN_REVISION' | 'APROBADO'
export type EstadoCasoPrueba = 'PENDIENTE' | 'EXITOSO' | 'FALLIDO'

/** Recurso de la API: se usa tal cual en la URL (/api/proyectos/:id/<tipo>). */
export type TipoElemento = 'requisitos' | 'modulos' | 'casos-prueba'

export interface ReferenciaItem {
  id: string
  codigo: string
  nombre: string
}

export interface ModuloItem extends ReferenciaItem {
  descripcion: string | null
}

export interface RequisitoItem extends ReferenciaItem {
  descripcion: string | null
  tipo: TipoRequisito
  prioridad: PrioridadRequisito
  estado: EstadoRequisito
  modulo: ReferenciaItem | null
}

export interface CasoPruebaItem extends ReferenciaItem {
  descripcion: string | null
  resultadoEsperado: string | null
  estado: EstadoCasoPrueba
  requisito: ReferenciaItem | null
}

export interface ElementosProyectoResponse {
  proyecto: { id: string; nombre: string }
  puedeEditar: boolean
  requisitos: RequisitoItem[]
  modulos: ModuloItem[]
  casosPrueba: CasoPruebaItem[]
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
