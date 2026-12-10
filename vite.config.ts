import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // index.html owns the integrated app; Commute is a lazy-loaded app section.
  // Keep the standalone beta entry available for isolated testing as well.
  ...(mode === 'commute-beta' ? { build: { outDir: 'dist-commute-beta', rollupOptions: { input: 'commute-beta.html' } } } : {}),
}))
