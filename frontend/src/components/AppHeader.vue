<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

interface UserProps {
  name: string
  role: string
}

defineProps<UserProps>()

const router = useRouter()
const authStore = useAuthStore()
const mostrarMenuPerfil = ref(false)
const cerrandoSesion = ref(false)

const emit = defineEmits<{
  (e: 'notifications-click'): void
  (e: 'profile-click'): void
}>()

async function cerrarSesion(): Promise<void> {
  if (cerrandoSesion.value) return

  cerrandoSesion.value = true
  try {
    await authStore.cerrarSesion()
    mostrarMenuPerfil.value = false
    await router.replace({ name: 'login' })
    authStore.finalizarCierreSesion()
  } finally {
    cerrandoSesion.value = false
  }
}
</script>

<template>
  <header class="vibedocs-header">
    <div class="brand-container">
      <RouterLink
        :to="role === 'Administrador' ? '/dashboard' : '/proyectos'"
        class="logo"
        :aria-label="role === 'Administrador' ? 'Ir al dashboard' : 'Ir a mis proyectos'"
      >
        <svg class="logo-icon" viewBox="0 0 66 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="0" y="13" width="10" height="22" rx="5" fill="#1E463E" />
          <rect x="14" y="2" width="10" height="44" rx="5" fill="#089184" />
          <rect x="28" y="11" width="10" height="26" rx="5" fill="#1E463E" />
          <rect x="42" y="2" width="10" height="44" rx="5" fill="#3BF0EC" />
          <rect x="56" y="13" width="10" height="22" rx="5" fill="#089184" />
        </svg>
        <span class="logo-text">VIBEDOCS</span>
      </RouterLink>
    </div>

    <div class="user-actions">
      <button 
        class="icon-btn" 
        title="Notificaciones" 
        @click="emit('notifications-click')"
      >
        <svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
        <span class="notification-dot"></span>
      </button>

      <div class="profile-wrapper">
        <button
          type="button"
          class="profile-pill"
          aria-haspopup="menu"
          :aria-expanded="mostrarMenuPerfil"
          @click="mostrarMenuPerfil = !mostrarMenuPerfil"
        >
        <div class="avatar-circle">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
          </svg>
        </div>
        <div class="profile-info">
          <span class="profile-name">{{ name }}</span>
          <span class="profile-role">{{ role }}</span>
        </div>
        </button>

        <div v-if="mostrarMenuPerfil" class="profile-menu" role="menu">
          <button
            type="button"
            class="logout-button"
            role="menuitem"
            :disabled="cerrandoSesion"
            @click="cerrarSesion"
          >
            {{ cerrandoSesion ? 'Cerrando sesión...' : 'Cerrar sesión' }}
          </button>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.vibedocs-header {
  height: 64px;
  background-color: #ffffff;
  border-bottom: 1px solid #e5e7eb;
  padding: 0 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  z-index: 40;
}

.brand-container {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
}

.logo-icon {
  height: 22px;
  width: auto;
}

.logo-text {
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: #0f172a;
}

.user-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.profile-wrapper {
  position: relative;
}

.icon-btn {
  position: relative;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 9999px;
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #475569;
  transition: all 0.2s ease;
}

.icon-btn:hover {
  background-color: #f1f5f9;
  color: #0f172a;
}

.action-icon {
  width: 18px;
  height: 18px;
}

.notification-dot {
  position: absolute;
  top: 7px;
  right: 8px;
  width: 6px;
  height: 6px;
  background-color: #ef4444;
  border-radius: 50%;
}

.profile-pill {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 8px;
  border: 0;
  background: transparent;
  font: inherit;
  transition: background-color 0.2s;
}

.profile-pill:hover {
  background-color: #f8fafc;
}

.avatar-circle {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid #cbd5e1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #334155;
  background-color: #ffffff;
}

.avatar-circle svg {
  width: 20px;
  height: 20px;
}

.profile-info {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.profile-name {
  font-size: 0.85rem;
  font-weight: 700;
  color: #1e293b;
}

.profile-role {
  font-size: 0.72rem;
  color: #64748b;
}

.profile-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 160px;
  padding: 6px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 8px 20px rgb(15 23 42 / 12%);
  z-index: 60;
}

.logout-button {
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #b91c1c;
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 600;
  text-align: left;
}

.logout-button:hover:not(:disabled) {
  background: #fef2f2;
}

.logout-button:disabled {
  cursor: wait;
  opacity: 0.65;
}
</style>