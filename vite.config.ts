import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { designVaultStoragePlugin } from './server-plugin';

export default defineConfig({
  base: './',
  server: {
    host: '::',
    port: 5188,
  },
  preview: {
    host: '::',
    port: 5188,
  },
  plugins: [react(), tailwindcss(), designVaultStoragePlugin()],
});
