import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import LoginView from '@/views/Login.vue'
import UserManagementView from '@/views/GestionUsuarios.vue'
import DashboardView from '@/views/DashboardView.vue'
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
      redirect: { name: 'dashboard' },
    },
    {
      path: '/proyectos/:id/elementos',
      name: 'elementos-proyecto',
      component: ElementosProyectoView,
    },
    {
      path: '/registro',
      name: 'register',
      component: LoginView,
    },
  ],
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  if (!authStore.sesionCargada) {
    await authStore.cargarSesion()
  }

  const esRutaAutenticacion =
    to.name === 'home' || to.name === 'login' || to.name === 'register'

  if (esRutaAutenticacion && authStore.usuario) {
    return { name: 'dashboard' }
  }

  if (!esRutaAutenticacion && !authStore.usuario) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.requiereAdministrador && !authStore.usuario?.esAdministrador) {
    return { name: 'dashboard' }
  }

  return true
})

export default router
