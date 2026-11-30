import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  /** The server reads the root `.env`; read its PORT too, so the proxy follows it (npm runs this in client/). */
  const { PORT = '3000' } = loadEnv(mode, '..', '')

  return {
    plugins: [vue(), tailwindcss()],
    server: {
      proxy: {
        '/api': `http://localhost:${PORT}`,
      },
    },
    test: {
      environment: 'jsdom',
    },
  }
})
