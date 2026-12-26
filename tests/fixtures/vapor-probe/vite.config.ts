import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  build: {
    cssCodeSplit: true,
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        style: resolve(import.meta.dirname, 'src/style.ts'),
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: ['vue'],
    },
  },
})
