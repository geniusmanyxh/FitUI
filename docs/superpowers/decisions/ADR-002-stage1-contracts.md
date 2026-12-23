# ADR-002：阶段 1 冻结契约与集成修正

状态：已接受（Lead，阶段 1 集成时）
关联：ADR-001（版本与 Vapor 陷阱）、P01/P02/P03 任务卡与交付报告

## 1. 组件元数据契约（冻结）

`component.meta.ts` 默认导出必须符合 `@fit-internal/generators` 的 `FitComponentMeta`：
`name`（Fit*/FitAi* PascalCase）、`dir`（kebab-case，与目录一致）、
`category`（basic|form|data|nav|feedback）、`description`（中文一句话）、
`exports`（入口全部命名导出）、`docs`（文档路由）、`examples`（示例标识）、
`status?`（stable|beta|experimental|deprecated）。
生成器对前缀错误、导出冲突、type-only 同名绑定 fail-fast。C01+ 全体组件遵循。

## 2. 主题机制（冻结）

- 根/容器 `data-fit-theme="light|dark"` 属性 + semantic.css 变量切换；存储键 `fit-theme`。
- `createThemeInitScript()` ES5 防闪烁脚本由应用入口内联。
- 优先级：局部显式 > 上层 Provider > 全局 setTheme > OS 偏好。
- `useTheme()` 返回 `{ theme, resolvedTheme, isDark, setTheme, toggleTheme }`；
  注入上下文内 `dispose` 为 no-op（防消费者停全局监听）。
- 公共类型 `FitColor/FitVariant/FitSize/FitThemeMode` 由 `@fit-internal/theme` 导出。
- teleport 内容经 `teleportProps` 继承主题。

## 3. 覆盖率豁免（认可 P03 方案）

阈值 Statements/Lines/Functions ≥90%、Branches ≥85% 不变。
豁免仅限：测试自身、纯示例、类型声明、component.meta.ts、生成器产出的 barrel 入口、
`internal/testing/src/playwright/**`（浏览器侧助手由 Playwright 套件覆盖，非 jsdom 可测）。
禁止以豁免为名排除业务逻辑。

## 4. 内部包消费规则

`@fit-internal/theme`、`@fit-internal/composables` 为 private 包，不发布。
发布包（ui/ai）以 devDependencies + `workspace:*` 引用，构建期 bundler 内联进 dist
（仅 vue external）；禁止放入 dependencies，避免发布产物引用未发布私有包。
组件源码禁止跨包相对路径导入（`../../../theme/src`），一律 workspace 包名。

## 5. 集成期修正（Lead，已验证）

1. **vue 全链 alias 解析**：`@vue/runtime-core`/`reactivity` 不是 vue 的直接依赖，
   从 vue 目录 `require.resolve` 会回退 pnpm 隐藏提升目录，可能命中 docs 侧 vue 3.5 副本
   （症状 `withTransitionEnabled is not a function`）。vitest.config.ts 改为沿真实依赖链
   vue → runtime-dom → runtime-core → reactivity 解析，并加版本断言 fail-fast。
2. **bin 默认根路径**：build.mjs/generate.mjs 的 `../../packages` 少一层，修正为 `../../../packages`。
3. **空包模块语义**：AI 库首批组件落地前生成器输出 `export {}` 根入口与 `_app` 参数，
   避免 TS2306 与 no-unused-vars。
4. **发布包构建 devDeps**：ui/ai 需 vue-tsc/typescript/@vitejs/plugin-vue/@vue/compiler-sfc
   （pnpm 严格隔离，vue-tsc 从包根 node_modules 解析）。
5. **样式源**：ui/ai 各自 `src/style/theme.css` 以 `@import '@fit-internal/theme/styles'`
   聚合公共主题；构建期作为单一共享模块去重（P01 契约）。
6. **消费夹具缓存进程共享**：`node_modules/.cache/p01-consumer` 为全局共享目录，
   包内测试已 `fileParallelism:false`，但**禁止同时运行两个 verify/test:package 进程**
   （跨进程仍会互相覆盖 app/dist）。门禁串行执行。
7. **消费侧构建 NODE_ENV**：runViteBuild 固定 NODE_ENV=production，
   避免 vitest（NODE_ENV=test）下 plugin-vue dev 分支向消费产物泄漏 `__file`。

## 6. 视觉基准延期项

dark 视觉基准当前与 light 像素一致（playground 尚未接 ConfigProvider）。
阶段 2 D02 接入主题后必须重生成 dark 基准并复跑 visual，此为阶段 2 验收项。
