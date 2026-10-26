<script setup lang="ts">
defineProps<{
  titulo: string
  valor: number | string
  detalle?: string
}>()
</script>

<template>
  <div class="summary-card">
    <span class="summary-title">{{ titulo }}</span>
    <div class="summary-bottom">
      <span class="summary-number">{{ valor }}</span>
      <span v-if="detalle" class="summary-badge">{{ detalle }}</span>
    </div>
  </div>
</template>

<style scoped>
.summary-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-title {
  font-size: 0.75rem;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.summary-bottom {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.summary-number {
  font-size: 1.6rem;
  font-weight: 800;
  color: #0f172a;
}

.summary-badge {
  font-size: 0.72rem;
  font-weight: 600;
  background-color: #ccfbf1;
  color: #0f766e;
  padding: 2px 8px;
  border-radius: 9999px;
}
</style>