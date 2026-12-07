import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        // Long-lived vendor + content chunks cache independently of app code.
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'react';
            if (id.includes('lucide-react')) return 'icons';
            return undefined;
          }
          if (/[\\/]src[\\/]data[\\/](questionBank|topicIntel\.generated|curriculumData|flashcards|currentAffairs)\.ts$/.test(id)) return 'content';
          return undefined;
        },
      },
    },
  },
});
