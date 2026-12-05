<script setup lang="ts">
import { useRoute } from 'vue-router'

defineProps<{
  esAdministrador: boolean
}>()

const route = useRoute()
</script>

<template>
  <aside class="vibedocs-sidebar">
    <div class="sidebar-group-title">MÓDULOS</div>
    <nav class="sidebar-menu">
      <RouterLink
        v-if="esAdministrador"
        to="/dashboard"
        class="menu-link"
        :class="{
          active:
            route.path === '/dashboard' ||
            (esAdministrador && route.path.startsWith('/proyectos/')),
        }"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
        <span>Dashboard</span>
      </RouterLink>
      <RouterLink
        v-if="!esAdministrador"
        to="/proyectos"
        class="menu-link"
        :class="{ active: route.path.startsWith('/proyectos') }"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path stroke-linecap="round" stroke-linejoin="round" d="M20 7h-4V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z" />
          </svg>
        <span>Proyectos</span>
      </RouterLink>
      <RouterLink
        v-if="esAdministrador"
        to="/usuarios"
        class="menu-link"
        :class="{ active: route.path.startsWith('/usuarios') }"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span>Usuarios</span>
      </RouterLink>
      <RouterLink
        to="/documentos"
        class="menu-link"
        :class="{ active: route.path.startsWith('/documentos') }"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <span>Documentos</span>
      </RouterLink>
      <RouterLink
        to="/reportes"
        class="menu-link"
        :class="{ active: route.path.startsWith('/reportes') }"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6m4 6V9m4 10V5" />
        </svg>
        <span>Reportes</span>
      </RouterLink>
      <RouterLink
        to="/configuracion"
        class="menu-link"
        :class="{ active: route.path.startsWith('/configuracion') }"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
          <path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <span>Configuración</span>
      </RouterLink>
    </nav>
  </aside>
</template>

<style scoped>
.vibedocs-sidebar {
  width: 230px;
  background-color: #ffffff;
  border-right: 1px solid #e5e7eb;
  padding: 22px 14px;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-group-title {
  font-size: 0.68rem;
  font-weight: 700;
  color: #94a3b8;
  letter-spacing: 0.06em;
  padding: 0 12px;
  margin-bottom: 10px;
}

.sidebar-menu {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.menu-link {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  text-decoration: none;
  font-size: 0.86rem;
  font-weight: 500;
  color: #475569;
  transition: all 0.15s ease;
}

.menu-link svg {
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
  color: #475569;
}

.menu-link:hover {
  background-color: #f1f5f9;
  color: #0f172a;
}

.menu-link.active {
  background-color: #ccf6ec;
  color: #0f766e;
  font-weight: 600;
}

.menu-link.active svg {
  color: #0f766e;
}
</style>
