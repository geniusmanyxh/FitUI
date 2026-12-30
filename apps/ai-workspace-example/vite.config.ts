import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: Number(process.env.FIT_AI_WORKSPACE_PORT ?? 5163),
    strictPort: true,
  },
})
