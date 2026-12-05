export interface UsuarioDashboard {
  id: string
  nombre: string
  correo: string
  esAdministrador: boolean
}

export const FASES_PROYECTO = [
  'Definición',
  'Especificación',
  'Diseño',
  'Construcción',
  'Pruebas',
  'Despliegue',
  'Cierre',
] as const

export type FaseProyecto = (typeof FASES_PROYECTO)[number]

export interface ProyectoItem {
  id: string | number
  nombre: string
  descripcion?: string | null
  lider: string | null
  miembrosCount?: number
  totalIntegrantes?: number
  faseActual: FaseProyecto
  estado?: string
  miRol?: string | null
  miPermiso?: string | null
  curso?: CursoProyectoItem | null
  integrantes?: IntegranteItem[]
}

export interface CursoProyectoItem {
  id: string
  nombre: string
  semestre: string
}

export interface UsuarioAsignable {
  id: string
  nombre: string
  correo: string
  esAdministrador: boolean
}

export interface RolProyectoItem {
  id: string
  nombre: string
  descripcion: string | null
}

export interface ProyectoCreado {
  id: string
  nombre: string
  descripcion: string | null
  faseActual: FaseProyecto
}

export interface IntegranteItem {
  id: string | number
  usuarioId: string
  nombre: string
  roles: { id: string; nombre: string }[]
  rolAsignado: string
  permiso: string
}

export interface DashboardResponse {
  usuario: UsuarioDashboard
  resumen: {
    totalProyectos?: number
    proyectosActivos?: number
    totalUsuarios: number | null
    tareasAsignadas: number | null
  }
  proyectos: ProyectoItem[]
}

export async function getDashboardData(): Promise<DashboardResponse> {
  const response = await fetch('/api/dashboard', { credentials: 'include' })
  const result = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) {
    throw new Error(result.error ?? 'No se pudo cargar el dashboard.')
  }

  return result as DashboardResponse
}

export const fetchDashboard = getDashboardData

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

export function crearProyectoApi(datos: {
  nombre: string
  descripcion?: string
  idCurso: string
  faseActual: FaseProyecto
}): Promise<ProyectoCreado> {
  return request<ProyectoCreado>('/api/proyectos', {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}

export function actualizarProyectoApi(
  id: string | number,
  datos: { nombre: string; descripcion: string | null; idCurso: string; faseActual: FaseProyecto },
): Promise<ProyectoCreado> {
  return request<ProyectoCreado>(`/api/proyectos/${encodeURIComponent(String(id))}`, {
    method: 'PUT',
    body: JSON.stringify(datos),
  })
}

export function avanzarFaseProyectoApi(
  id: string | number,
): Promise<{ id: string; faseActual: FaseProyecto }> {
  return request<{ id: string; faseActual: FaseProyecto }>(
    `/api/proyectos/${encodeURIComponent(String(id))}/fase/avanzar`,
    { method: 'POST' },
  )
}

export function listarUsuariosProyectoApi(): Promise<UsuarioAsignable[]> {
  return request<UsuarioAsignable[]>('/api/usuarios')
}

export function listarRolesProyectoApi(): Promise<RolProyectoItem[]> {
  return request<RolProyectoItem[]>('/api/proyectos/roles')
}

export function listarCursosProyectoApi(): Promise<CursoProyectoItem[]> {
  return request<CursoProyectoItem[]>('/api/usuarios/cursos')
}

export function eliminarProyectoApi(id: string | number): Promise<void> {
  return request<void>(`/api/proyectos/${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
  })
}

export function registrarIntegranteApi(datos: {
  proyectoId: string | number
  idUsuario: string
  idsRoles: string[]
  permiso?: 'LECTURA' | 'EDITOR' | 'COMENTARIO'
}): Promise<unknown> {
  return request(`/api/proyectos/${encodeURIComponent(String(datos.proyectoId))}/integrantes`, {
    method: 'POST',
    body: JSON.stringify({
      idUsuario: datos.idUsuario,
      idsRoles: datos.idsRoles,
      permiso: datos.permiso ?? 'LECTURA',
    }),
  })
}

export function actualizarIntegranteApi(
  idProyecto: string | number,
  idParticipacion: string | number,
  datos: { idsRoles: string[]; permiso: 'LECTURA' | 'EDITOR' | 'COMENTARIO' },
): Promise<unknown> {
  return request(
    `/api/proyectos/${encodeURIComponent(String(idProyecto))}/integrantes/${encodeURIComponent(String(idParticipacion))}`,
    {
      method: 'PUT',
      body: JSON.stringify(datos),
    },
  )
}
