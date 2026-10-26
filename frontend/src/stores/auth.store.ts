import { ref } from 'vue'
import { defineStore } from 'pinia'

export type UsuarioSesion = {
  id: string
  nombre: string
  correo: string
  esAdministrador: boolean
}

export const useAuthStore = defineStore('auth', () => {
  const usuario = ref<UsuarioSesion | null>(null)
  const sesionCargada = ref(false)
  const mensajeExito = ref('')
  const cerrandoSesion = ref(false)

  async function cargarSesion(): Promise<void> {
    try {
      const response = await fetch('/api/sesion/me', { credentials: 'include' })
      usuario.value = response.ok
        ? ((await response.json()) as { usuario: UsuarioSesion }).usuario
        : null
    } catch {
      usuario.value = null
    } finally {
      sesionCargada.value = true
    }
  }

  async function cerrarSesion(): Promise<void> {
    cerrandoSesion.value = true
    try {
      await fetch('/api/sesion/logout', {
        method: 'POST',
        credentials: 'include',
      })
      usuario.value = null
    } catch (error) {
      cerrandoSesion.value = false
      throw error
    }
  }

  function finalizarCierreSesion(): void {
    cerrandoSesion.value = false
  }

  function establecerMensajeExito(mensaje: string): void {
    mensajeExito.value = mensaje
  }

  function limpiarMensajeExito(): void {
    mensajeExito.value = ''
  }

  return {
    usuario,
    sesionCargada,
    mensajeExito,
    cerrandoSesion,
    cargarSesion,
    cerrarSesion,
    finalizarCierreSesion,
    establecerMensajeExito,
    limpiarMensajeExito,
  }
})
