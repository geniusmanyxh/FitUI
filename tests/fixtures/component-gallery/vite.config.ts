import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: Number(process.env.FIT_GALLERY_PORT ?? 5310),
    strictPort: true,
  },
})
