import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Konfigurasi Vite: mengaktifkan plugin React untuk JSX dan hot reload.
export default defineConfig({
  plugins: [react()],
})
