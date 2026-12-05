export interface UsuarioDashboard {
  id: string
  nombre: string
  correo: string
  esAdministrador: boolean
}

export interface ProyectoItem {
  id: string | number
  nombre: string
  descripcion?: string | null
  lider: string | null
  miembrosCount?: number
  totalIntegrantes?: number
  faseActual?: string
  estado?: string
  miRol?: string | null
  miPermiso?: string | null
  integrantes?: IntegranteItem[]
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
}

export interface IntegranteItem {
  id: string | number
  nombre: string
  rolAsignado: string
  permiso: string
}

export interface DashboardResponse {
  usuario: UsuarioDashboard
  resumen: {
    totalProyectos?: number
    proyectosActivos?: number
    totalUsuarios: number | null
    alertasInconsistencias: number | null
    tareasAsignadas: number | null
  }
  proyectos: ProyectoItem[]
  alarmas?: AlarmaItem[]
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
}): Promise<ProyectoCreado> {
  return request<ProyectoCreado>('/api/proyectos', {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}

export function listarUsuariosProyectoApi(): Promise<UsuarioAsignable[]> {
  return request<UsuarioAsignable[]>('/api/usuarios')
}

export function listarRolesProyectoApi(): Promise<RolProyectoItem[]> {
  return request<RolProyectoItem[]>('/api/proyectos/roles')
}

export function eliminarProyectoApi(id: string | number): Promise<void> {
  return request<void>(`/api/proyectos/${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
  })
}

export type TipoAlarma = 'SIN_INTEGRANTES' | 'SIN_JEFE' | 'SIN_EDITOR'

export interface AlarmaItem {
  id: string
  tipo: TipoAlarma
  mensaje: string
  idProyecto: string
  nombreProyecto: string
}

export function registrarIntegranteApi(datos: {
  proyectoId: string | number
  idUsuario?: string
  idsRoles?: string[]
  rol?: string
  permiso?: 'LECTURA' | 'EDITOR' | 'COMENTARIO'
  nombreCompleto?: string
}): Promise<unknown> {
  return (async () => {
    let idUsuario = datos.idUsuario
    let idsRoles = datos.idsRoles

    if (!idUsuario && datos.nombreCompleto) {
      const usuarios = await request<Array<{ id: string; nombre: string }>>('/api/usuarios')
      const nombreBuscado = datos.nombreCompleto.trim().toLocaleLowerCase()
      idUsuario = usuarios.find(
        (usuario) => usuario.nombre.trim().toLocaleLowerCase() === nombreBuscado,
      )?.id
    }

    if (!idsRoles?.length && datos.rol) {
      const roles = await request<Array<{ id: string; nombre: string }>>('/api/proyectos/roles')
      const rolBuscado = datos.rol.trim().toLocaleLowerCase()
      idsRoles = roles
        .filter((rol) => rol.nombre.trim().toLocaleLowerCase() === rolBuscado)
        .map((rol) => rol.id)
    }

    if (!idUsuario || !idsRoles?.length) {
      throw new Error('El usuario o el rol seleccionado no existe en el sistema.')
    }

    const permiso = datos.permiso === 'EDITOR'
      ? 'EDITOR'
      : datos.permiso === 'COMENTARIO'
        ? 'COMENTARIO'
        : 'LECTURA'

    return request(`/api/proyectos/${encodeURIComponent(String(datos.proyectoId))}/integrantes`, {
      method: 'POST',
      body: JSON.stringify({ idUsuario, idsRoles, permiso }),
    })
  })()

}
