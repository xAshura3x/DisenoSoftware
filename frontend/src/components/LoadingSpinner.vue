<script setup lang="ts">
withDefaults(
  defineProps<{
    mensaje?: string
  }>(),
  {
    mensaje: 'Cargando...',
  },
)
</script>

<template>
  <div class="loading-container" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span>
    <span class="loading-message">{{ mensaje }}</span>
  </div>
</template>

<style scoped>
.loading-container {
  display: flex;
  flex: 1;
  min-height: 280px;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 32px;
  color: #64748b;
  background: #f8fafc;
}

.spinner {
  width: 30px;
  height: 30px;
  flex: 0 0 auto;
  border: 3px solid #ccfbf1;
  border-top-color: #0d9488;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-message {
  font-size: 0.9rem;
  font-weight: 600;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
