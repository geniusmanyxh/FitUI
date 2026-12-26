// 组件库构建管线：Vite 8 多入口 lib 构建 + 每组件 CSS 关联 + vue-tsc d.ts + exports 同步校验。
// 本文件被 bin/build.mjs 以 Node 原生 TS 执行，保持单文件、无相对模块导入。
// 实验结论（Vite 8.4.5 rolldown）：lib 多入口 + cssCodeSplit 下组件入口不产出 CSS、
// JS 不注入 CSS import，故 CSS 产物由本管线基于源码经 preprocessCSS 确定性生成。
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { build, preprocessCSS, resolveConfig } from 'vite'

export interface BuildOptions {
  root: string
}

interface ManifestComponent {
  name: string
  dir: string
  exports: string[]
}

interface Manifest {
  package: string
  kind: 'ui' | 'ai'
  components: ManifestComponent[]
}

type ExportValue = string | { types: string; import: string }
type ExportsMap = Record<string, ExportValue>

const CSS_IMPORT_ORDER = ['tokens.css', 'index.css']

async function listCssFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = entries.filter((e) => e.isFile() && e.name.endsWith('.css')).map((e) => e.name)
  return files.sort((a, b) => {
    const ia = CSS_IMPORT_ORDER.indexOf(a)
    const ib = CSS_IMPORT_ORDER.indexOf(b)
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    return a.localeCompare(b)
  })
}

async function collectDistCss(distDir: string): Promise<string[]> {
  const found: string[] = []
  async function walk(dir: string): Promise<void> {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.name.endsWith('.css')) found.push(full)
    }
  }
  await walk(distDir)
  return found
}

function flattenExportValues(exports: ExportsMap): string[] {
  return Object.values(exports).flatMap((value) =>
    typeof value === 'string' ? [value] : [value.types, value.import],
  )
}

/** 校验 exports：目标存在、无内部包泄漏、无绝对路径、dev 不指 dist、publish 不指 src。 */
export async function validateExports(root: string): Promise<string[]> {
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf-8')) as {
    exports?: ExportsMap
    publishConfig?: { exports?: ExportsMap }
  }
  const errors: string[] = []
  const checks: Array<[string, ExportsMap, 'dev' | 'publish']> = [
    ['exports', pkg.exports ?? {}, 'dev'],
    ['publishConfig.exports', pkg.publishConfig?.exports ?? {}, 'publish'],
  ]
  for (const [label, map, mode] of checks) {
    for (const value of flattenExportValues(map)) {
      if (!value.startsWith('./')) {
        errors.push(`${label} 含非相对路径（绝对路径/裸模块）: ${value}`)
        continue
      }
      if (value.includes('@fit-internal/')) {
        errors.push(`${label} 泄漏内部包: ${value}`)
      }
      if (mode === 'publish' && value.startsWith('./src/')) {
        errors.push(`${label} 指向源码: ${value}`)
      }
      if (mode === 'dev' && value.startsWith('./dist/')) {
        errors.push(`${label} 指向产物: ${value}`)
      }
      if (!existsSync(join(root, value))) {
        errors.push(`${label} 目标不存在: ${value}`)
      }
    }
  }
  return errors
}

export async function buildPackage(options: BuildOptions): Promise<{ components: number }> {
  const root = resolve(options.root)
  const src = join(root, 'src')
  const dist = join(root, 'dist')
  const manifest = JSON.parse(
    await readFile(join(src, 'generated/manifest.json'), 'utf-8'),
  ) as Manifest
  const components = manifest.components

  const iconsDir = join(src, 'icons')
  const icons = existsSync(iconsDir)
    ? (await readdir(iconsDir)).filter((f) => f.endsWith('.ts')).map((f) => f.replace(/\.ts$/, ''))
    : []

  const entry: Record<string, string> = {
    index: join(src, 'index.ts'),
    full: join(src, 'full.ts'),
    resolver: join(src, 'resolver/index.ts'),
    vite: join(src, 'vite/index.ts'),
    style: join(src, 'style.ts'),
    theme: join(src, 'theme.ts'),
  }
  for (const c of components) entry[`${c.dir}/index`] = join(src, c.dir, 'index.ts')
  for (const icon of icons) entry[`icons/${icon}`] = join(src, 'icons', `${icon}.ts`)

  // 1) JS 多入口构建：external vue，CSS 不内联进 JS。
  // Vite 8 以 process.env.NODE_ENV 判定 isProduction；调用环境（如 vitest 的 NODE_ENV=test）
  // 会使 plugin-vue 走 dev 分支并向产物注入 __file 构建机绝对路径，必须显式固定 production。
  const prevNodeEnv = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    await build({
      root,
      configFile: false,
      plugins: [vue()],
      logLevel: 'warn',
      build: {
        outDir: 'dist',
        emptyOutDir: true,
        minify: false,
        cssMinify: false,
        cssCodeSplit: true,
        lib: { entry, formats: ['es'] },
        // ai 包运行时外部化 markdown-it/shiki（ADR-006 §3）；shiki 经源码 dynamic
        // import 消费，外部化后保留 import('shiki') 异步分包语义，禁进首屏依赖图
        rolldownOptions: {
          external:
            manifest.kind === 'ai'
              ? ['vue', /^vue\//, 'markdown-it', /^markdown-it\//, 'shiki', /^shiki\//]
              : ['vue', /^vue\//],
        },
      },
    })
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = prevNodeEnv
  }

  // 2) CSS 确定性产物：theme 单模块（组件 JS 副作用共享引入）、每组件独立 style.css、style.css 汇总全量
  const cssConfig = await resolveConfig({ root, configFile: false }, 'build')
  for (const file of await collectDistCss(dist)) await rm(file)

  const themeFile = join(src, 'style/theme.css')
  const theme = await preprocessCSS(await readFile(themeFile, 'utf-8'), themeFile, cssConfig)
  await writeFile(join(dist, 'theme.css'), theme.code, 'utf-8')

  const componentCss: string[] = []
  for (const c of components) {
    const styleDir = join(src, c.dir, 'style')
    const files = await listCssFiles(styleDir)
    const source = (await Promise.all(files.map((f) => readFile(join(styleDir, f), 'utf-8')))).join(
      '\n',
    )
    const processed = await preprocessCSS(source, join(styleDir, 'index.css'), cssConfig)
    componentCss.push(processed.code)
    await mkdir(join(dist, c.dir), { recursive: true })
    // style.css 仅含组件自身样式；主题经 JS 副作用以共享模块引入，
    // 避免 @import 在每个 CSS 产物内各自内联导致主题重复。
    await writeFile(join(dist, c.dir, 'style.css'), processed.code, 'utf-8')
    // 组件 JS 副作用关联公共主题 + 自身 CSS
    const jsFile = join(dist, c.dir, 'index.js')
    const js = await readFile(jsFile, 'utf-8')
    if (!js.startsWith("import '../theme.css'")) {
      await writeFile(jsFile, `import '../theme.css'\nimport './style.css'\n${js}`, 'utf-8')
    }
  }
  await writeFile(join(dist, 'style.css'), [theme.code, ...componentCss].join('\n'), 'utf-8')
  await writeFile(join(dist, 'theme.js'), "import './theme.css'\n", 'utf-8')
  await writeFile(join(dist, 'style.js'), "import './style.css'\n", 'utf-8')
  // full 入口全量语义：关联汇总样式（根入口保持纯 JS 再导出以支持按需摇树）
  const fullFile = join(dist, 'full.js')
  const fullJs = await readFile(fullFile, 'utf-8')
  if (!fullJs.startsWith("import './style.css'")) {
    await writeFile(fullFile, `import './style.css'\n${fullJs}`, 'utf-8')
  }

  // 3) vue-tsc 产出 d.ts（rootDir src → dist）
  const vueTsc = spawnSync(
    process.execPath,
    [join(root, 'node_modules/vue-tsc/bin/vue-tsc.js'), '-p', 'tsconfig.build.json'],
    {
      cwd: root,
      encoding: 'utf-8',
      env: { ...process.env, LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' },
      timeout: 200_000,
    },
  )
  if (vueTsc.error || vueTsc.status !== 0) {
    // .error 覆盖进程未能启动的场景（如 vue-tsc 未安装时 ENOENT），给出可读报错
    throw new Error(
      `vue-tsc 失败${vueTsc.error ? `（${vueTsc.error.message}）` : ''}:\n${vueTsc.stdout}\n${vueTsc.stderr}`,
    )
  }

  // 4) exports 同步生成（dev → src，publishConfig → dist）并校验
  const dev: ExportsMap = {
    '.': './src/index.ts',
    './full': './src/full.ts',
    './resolver': './src/resolver/index.ts',
    './vite': './src/vite/index.ts',
    './style': './src/style.ts',
    './theme': './src/theme.ts',
  }
  const pub: ExportsMap = {
    '.': { types: './dist/index.d.ts', import: './dist/index.js' },
    './full': { types: './dist/full.d.ts', import: './dist/full.js' },
    './resolver': { types: './dist/resolver/index.d.ts', import: './dist/resolver.js' },
    './vite': { types: './dist/vite/index.d.ts', import: './dist/vite.js' },
    './style': './dist/style.css',
    './theme': './dist/theme.css',
  }
  for (const c of components) {
    dev[`./${c.dir}`] = `./src/${c.dir}/index.ts`
    dev[`./${c.dir}/style.css`] = `./src/${c.dir}/style/index.css`
    pub[`./${c.dir}`] = {
      types: `./dist/${c.dir}/index.d.ts`,
      import: `./dist/${c.dir}/index.js`,
    }
    pub[`./${c.dir}/style.css`] = `./dist/${c.dir}/style.css`
  }
  for (const icon of icons) {
    dev[`./icons/${icon}`] = `./src/icons/${icon}.ts`
    pub[`./icons/${icon}`] = {
      types: `./dist/icons/${icon}.d.ts`,
      import: `./dist/icons/${icon}.js`,
    }
  }
  dev['./package.json'] = './package.json'
  pub['./package.json'] = './package.json'

  const pkgFile = join(root, 'package.json')
  const pkg = JSON.parse(await readFile(pkgFile, 'utf-8')) as Record<string, unknown>
  pkg.exports = dev
  pkg.publishConfig = { ...(pkg.publishConfig as object | undefined), exports: pub }
  // 组件/样式入口 JS/TS 自身带 CSS 副作用导入，必须显式声明，
  // 否则消费侧 rolldown 依据 sideEffects 白名单将其摇掉导致样式丢失。
  pkg.sideEffects = [
    '**/*.css',
    './src/*/index.ts',
    './src/full.ts',
    './src/style.ts',
    './src/theme.ts',
    './dist/*/index.js',
    './dist/full.js',
    './dist/style.js',
    './dist/theme.js',
  ]
  await writeFile(pkgFile, JSON.stringify(pkg, null, 2) + '\n', 'utf-8')

  const errors = await validateExports(root)
  if (errors.length > 0) {
    throw new Error(`exports 校验失败:\n${errors.join('\n')}`)
  }

  return { components: components.length }
}
