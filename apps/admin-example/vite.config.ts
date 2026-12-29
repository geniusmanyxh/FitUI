import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: Number(process.env.FIT_ADMIN_PORT ?? 5148),
    strictPort: true,
  },
})
