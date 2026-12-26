import { defineConfig } from 'vite';

export default defineConfig({
  // The leading dot allows every address under this domain, so a new ngrok tunnel works without an edit here.
  server: { port: 5186, allowedHosts: ['.ngrok-free.app'] },
  build: { target: 'es2023', chunkSizeWarningLimit: 1500 },
});
