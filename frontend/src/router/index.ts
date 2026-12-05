import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import LoginView from '@/views/Login.vue'
import UserManagementView from '@/views/GestionUsuarios.vue'
import DashboardView from '@/views/DashboardView.vue'
import ProjectsView from '@/views/ProyectosView.vue'
import ElementosProyectoView from '@/views/ElementosProyectoView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: LoginView,
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
    },
    {
      path: '/usuarios',
      name: 'user-management',
      component: UserManagementView,
      meta: { requiereAdministrador: true },
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: DashboardView,
    },
    {
      path: '/proyectos',
      name: 'projects',
      component: ProjectsView,
    },
    {
      path: '/proyectos/:id/elementos',
      name: 'elementos-proyecto',
      component: ElementosProyectoView,
    },
    {
      path: '/registro',
      redirect: { name: 'login' },
    },
  ],
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  if (!authStore.sesionCargada) {
    await authStore.cargarSesion()
  }

  const esRutaAutenticacion =
    to.name === 'home' || to.name === 'login'

  if (esRutaAutenticacion && authStore.usuario) {
    return { name: authStore.usuario.esAdministrador ? 'dashboard' : 'projects' }
  }

  if (!esRutaAutenticacion && !authStore.usuario) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.name === 'dashboard' && !authStore.usuario?.esAdministrador) {
    return { name: 'projects' }
  }

  if (to.name === 'projects' && authStore.usuario?.esAdministrador) {
    return { name: 'dashboard' }
  }

  if (to.meta.requiereAdministrador && !authStore.usuario?.esAdministrador) {
    return { name: 'projects' }
  }

  return true
})

export default router
