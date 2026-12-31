import vue from '@vitejs/plugin-vue'
import fitVaporPlugin from '@geniusmanyxh/fit-ui/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), fitVaporPlugin()],
  server: {
    port: Number(process.env.FIT_MIGRATION_PORT ?? 5153),
    strictPort: true,
  },
})
