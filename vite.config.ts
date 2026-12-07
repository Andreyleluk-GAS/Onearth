import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: process.env.DEPLOY_TARGET === 'prod' ? '/' : '',
  server: {
    host: '0.0.0.0',
    port: 3000,
    open: false,
    watch: {
      ignored: [
        '**/start_data/**',
        '**/Feedback/**',
        '**/.git/**',
        '**/.agents/**',
        '**/_ONLINE_CAD/**',
        '**/.venv/**',
        '**/*.zip',
        '**/*.step',
        '**/*.stp',
        '**/*.iges',
        '**/__pycache__/**',
      ],
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
