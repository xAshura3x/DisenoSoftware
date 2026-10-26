<script setup lang="ts">
interface FooterProps {
  copyright?: string
  version?: string
}

withDefaults(defineProps<FooterProps>(), {
  copyright: '© 2026 DocFlow Inc. Todos los derechos reservados.',
  version: 'Versión 1.0.0'
})
</script>

<template>
  <footer class="vibedocs-footer">
    <span class="footer-copy">{{ copyright }}</span>
    <span class="footer-version">{{ version }}</span>
  </footer>
</template>

<style scoped>
.vibedocs-footer {
  height: 48px;
  background-color: #ffffff;
  border-top: 1px solid #e5e7eb;
  padding: 0 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.75rem;
  color: #94a3b8;
  margin-top: auto;
}

.footer-copy {
  letter-spacing: 0.01em;
}

.footer-version {
  font-weight: 500;
}
</style>