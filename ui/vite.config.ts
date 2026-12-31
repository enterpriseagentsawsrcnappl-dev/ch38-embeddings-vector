import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The browser only talks to this origin. Dev and preview servers forward
// /api/* (with the /api prefix removed) and the Swagger routes to the FastAPI backend.
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:19038';

const forward = { target: apiTarget, changeOrigin: true };

const proxy = {
  '/api/': { ...forward, rewrite: (path: string) => path.replace(/^\/api/, '') },
  '/openapi.json': forward,
  '/docs': forward,
};

export default defineConfig({
  plugins: [react()],
  server: { port: 18038, proxy },
  preview: { port: 18038, proxy },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
