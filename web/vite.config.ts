import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Mapbox (vue 3D) pese environ 1,7 Mo : il est charge a la demande.
  build: { chunkSizeWarningLimit: 2000 },
});
