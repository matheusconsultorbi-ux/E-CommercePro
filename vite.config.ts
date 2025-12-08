import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'esnext',
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor_react: ['react', 'react-dom'],
          vendor_ui: ['lucide-react'],
          feature_ai: ['@google/genai'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
});