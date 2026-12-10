import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-motion': ['framer-motion'],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-observability': [
            '@sentry/react',
            '@datadog/browser-rum',
            '@newrelic/browser-agent',
            '@opentelemetry/api',
            '@opentelemetry/sdk-trace-web',
            '@opentelemetry/exporter-trace-otlp-http',
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
