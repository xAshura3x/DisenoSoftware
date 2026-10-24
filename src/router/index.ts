import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/PaginaPrincipal.vue'
import LoginView from '@/views/LoginRegistro.vue'
import UserManagementView from '@/views/GestionUsuarios.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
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
      beforeEnter: async (to) => {
        try {
          const response = await fetch('/api/auth/me', { credentials: 'same-origin' })
          if (response.status === 401) {
            return { name: 'login', query: { redirect: to.fullPath } }
          }
          return true
        } catch {
          return true
        }
      },
    },
  ],
})

export default router
