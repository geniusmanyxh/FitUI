import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: Number(process.env.FIT_PLAYGROUND_PORT ?? 5100),
    strictPort: true,
  },
})
