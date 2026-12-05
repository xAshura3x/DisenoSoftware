<script setup lang="ts">
defineProps<{
  puedeEditar: boolean
  puedeEliminar: boolean
  nombre: string
}>()

const emit = defineEmits<{
  (e: 'editar'): void
  (e: 'eliminar'): void
}>()
</script>

<template>
  <button
    v-if="puedeEditar"
    type="button"
    class="action-icon-btn"
    :title="`Editar ${nombre}`"
    :aria-label="`Editar ${nombre}`"
    @click="emit('editar')"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125"
      />
    </svg>
  </button>
  <button
    v-if="puedeEliminar"
    type="button"
    class="action-icon-btn delete"
    :title="`Eliminar ${nombre}`"
    :aria-label="`Eliminar ${nombre}`"
    @click="emit('eliminar')"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
      />
    </svg>
  </button>
</template>

<style scoped>
.action-icon-btn {
  background: transparent;
  border: 0;
  color: #475569;
  padding: 4px 6px;
  cursor: pointer;
  border-radius: 4px;
  transition: color 0.15s, background-color 0.15s;
}

.action-icon-btn svg {
  width: 17px;
  height: 17px;
}

.action-icon-btn:hover {
  color: #0f172a;
  background-color: #f1f5f9;
}

.action-icon-btn.delete:hover {
  color: #dc2626;
  background-color: #fef2f2;
}
</style>
