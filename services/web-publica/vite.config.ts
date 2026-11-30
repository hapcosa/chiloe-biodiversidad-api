import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// El portal se sirve en la raíz del gateway, así que /api/... es el mismo
// origen y no hay URL de API que configurar en runtime. En `npm run dev` corre
// fuera del gateway y el proxy reproduce ese mismo origen; las lecturas no
// piden sesión (ADR #29), igual que en producción.
export default defineConfig({
  base: '/',
  plugins: [react()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: process.env.WEB_API_TARGET ?? 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
