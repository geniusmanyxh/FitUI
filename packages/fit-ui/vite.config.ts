import { defineConfig } from 'vitest/config'
import type { ServerOptions } from 'vite'
import { resolve } from 'path'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
// import VueSetupExtend from 'vite-plugin-vue-setup-extend'
import UnoCSS from './config/unocss'
// import dts from 'vite-plugin-dts'
import dts from 'unplugin-dts/vite';
import DefineOptions from 'unplugin-vue-define-options/vite'

type ExportsType = 'default' | 'named' | 'none' | 'auto'

const rollupOptions = {
  external: ['vue', 'vue-router','tj-jstools','shiki'],
  input: {
    entry: resolve(__dirname, "./src/entry.ts"),
    full: resolve(__dirname, "./src/full.ts"),
    components: resolve(__dirname, "./src/components.ts"),
  },
  output: [
    {
      format: 'es',
      dir: 'dist/es',
      entryFileNames: '[name].js',
      // chunkFileNames: 'chunks/[name]-[hash].js',
      assetFileNames: '[name].[ext]',
      globals: { vue: 'Vue','tj-jstools':'TJJSTOOLS','shiki':'ShikiCore' },

      exports: 'named',
      preserveModules: true,
      preserveModulesRoot: './',
      // preserveEntrySignatures: 'allow-extension',
    },
    {
      format: 'cjs',
      dir: 'dist/lib',
      entryFileNames: '[name].js',
      // chunkFileNames: 'chunks/[name]-[hash].js',
      assetFileNames: '[name].[ext]',
      globals: { vue: 'Vue','tj-jstools':'TJJSTOOLS','shiki':'ShikiCore' },
      exports: 'named',
      preserveModules: true,
      preserveModulesRoot: './',
      // preserveEntrySignatures: 'allow-extension',
    },
  ],
} as any;

export const config = defineConfig({
  define: {
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true'
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.json'],
    alias: {
      '@': resolve(__dirname, 'src'),
      '@utils': resolve(__dirname, 'utils'),
      '@enums': resolve(__dirname, 'enums'),
      '@ftypes': resolve(__dirname, 'ftypes'),
      '@fstyles': resolve(__dirname, 'styles'),
    },
    tsconfigPaths: true,
  },
  plugins: [
    vue(),
    vueJsx(),
    // VueSetupExtend(),
    UnoCSS(),
    dts({
      // 使用本包 tsconfig 作为编译选项来源
      tsconfigPath: resolve(__dirname, './tsconfig.json'),
      bundleTypes: true,
      // dts 自己会用 include 作为 root files，因此需要把依赖到的 utils/enums/ftypes 以及 shims 一并列出来
      include: [
        'src/**/*.ts',
        'src/**/*.tsx',
        'src/**/*.vue',
        'utils/**/*.ts',
        'enums/**/*.ts',
        'ftypes/**/*.ts',
        'shims-vue.d.ts',
      ],
      exclude: [
        'src/**/__tests__/**',
        'dist/**',
        'demo/**',
      ],
    }),
    DefineOptions() as any,
  ],
  server: {
    host: '0.0.0.0',
    port: 8444,
    open: false,
    https: false as unknown as ServerOptions['https'], // 显式指定类型
  },
  css: {
    preprocessorOptions: {
      scss: {
        // @ts-ignore
        api: 'modern-compiler' as any,
        // 移除 additionalData，改为显式引入
      }
    },
  },
  
  build: {
    target: 'esnext',
    rollupOptions,
    minify: false,
    // 默认不生成 sourcemap（生产模式），可通过 --sourcemap 开启
    sourcemap: false,
    reportCompressedSize: true,
    lib: {
      entry: './src/entry.ts',
      name: 'FitUI',
      fileName: 'fitui',
    },
    outDir: './dist',
  },
  test: {
    globals: true,
    environment: 'happy-dom',
  },
})

export default config
