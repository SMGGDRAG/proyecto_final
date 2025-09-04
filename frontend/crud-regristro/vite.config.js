// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  // 👇  Esto va FUERA de plugins
  resolve: {
    alias: {
      // Acceso rápido a todo "src"
      '@': path.resolve(__dirname, 'src'),
      // Alias puntual para el componente Login
      'Login': path.resolve(__dirname, 'src/Login.jsx'),   // ajusta la ruta real
    },
  },
});
