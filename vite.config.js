import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    proxy: {
      '/backend': {
        target: 'http://localhost/Phinisi%20(melinda)',
        changeOrigin: true,
      }
    }
  }
});
