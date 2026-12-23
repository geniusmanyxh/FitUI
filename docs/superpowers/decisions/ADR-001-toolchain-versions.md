# ADR-001：工具链版本冻结与 Vapor 兼容性验证（阶段 0）

状态：已接受（Lead，2026-12-23）
适用范围：v2/ 全部工作区包。版本变更只能由 Lead 修改 pnpm-workspace.yaml catalog 并提交锁文件。

## 冻结版本（npm 实测 + 本地安装验证）

| 依赖 | 版本 | 说明 |
|---|---|---|
| vue / @vue/compiler-sfc | 3.6.0-rc.20 | vue 自带 runtime-vapor；exports ./compiler-sfc |
| vite | 8.4.5 | Rolldown 内核 |
| @vitejs/plugin-vue | 6.1.2 | 原生 Vapor 支持（见下） |
| vitest / @vitest/coverage-v8 | 4.1.12 | 勿升 5.x（peer vite 不兼容） |
| typescript | 5.9.3 | 禁升 6/7 原生版（vue-tsc 未验证） |
| vue-tsc | 3.4.4 | Vapor SFC 类型检查通过 |
| vitepress | 2.0.0-alpha.21 | 自带 vue 3.5/vite 8.3，与应用侧版本边界隔离，docs 不用 catalog vue |
| jsdom | 31.3.0 | 单测环境 |
| unplugin-vue-components | 32.1.0 | vapor 模板识别待验证 |
| oxlint / oxfmt | 1.99.0 / 0.84.0 | lint 仅 ts；fmt 配置 .oxfmtrc.json |
| @playwright/test | 1.66.1 | P03 使用 |
| axe-core | 4.14.1 | 无障碍 |
| @changesets/cli | 3.2.0 | R01 使用 |
| @types/node | 24.19.5 | Node 24.12.0 / pnpm 10.27.0 |

## 兼容性验证结论（全部有命令执行证据）

1. **plugin-vue Vapor 支持**：源码 dist/index.d.mts 确认——SFC `<script setup lang="ts" vapor>`
   标记自动识别；插件级 `vapor: true` 可作为无标记 SFC 的兜底（默认 false）。
   项目规范：组件 SFC 一律显式带 vapor 标记。
2. **vue 的 Node 入口不含 Vapor API**（关键陷阱）：`require('vue')` / Node ESM 直连仅导出
   defineVaporAsyncComponent 与 interop 开关，无 createVaporApp。Vapor API 仅存在于
   esm-bundler 构建（`export * from '@vue/runtime-vapor'`）。
   → vitest.config.ts 已将 vue 与整条 @vue 运行时链（runtime-dom/runtime-core/runtime-vapor/
   reactivity/shared）用正则精确 alias 到各自 dist/*.esm-bundler.js，并
   `test.server.deps.inline: ['vue', /^@vue\//]`。此配置为 P03 测试宿主的既定基础，不得回退。
3. **Vapor defineModel 同步读回行为**：父级绑定 v-model 时，`model.value += 1` 后立即读
   `model.value` 返回旧 prop 值（更新经父组件回流）。组件内必须用本地变量承载下一个值再
   emit（见 tests/fixtures/vapor-probe/src/probe.vue onClick）。所有组件工程师必须遵守。
4. **Vite 8 lib 多入口 + CSS 分割**：`build.lib.entry: {index, style}` + `cssCodeSplit: true`
   + `build.rollupOptions.external: ['vue']` 实测可用；产物 dist/index.js（不含 CSS）、
   dist/style.js（空壳）、dist/style.css（按入口名命名）。vue-tsc -p tsconfig.build.json
   （declaration + emitDeclarationOnly）产出 index.d.ts / probe.vue.d.ts。
5. **pnpm 环境注意**：本环境 pnpm install 默认 frozen-lockfile；Lead 增改依赖后必须
   `pnpm install --no-frozen-lockfile`。
6. **oxfmt**：配置文件 .oxfmtrc.json（semi:false、singleQuote:true、printWidth:100）。
   `pnpm format:check` = `oxfmt --check .` 实测可用。

## 验证实测记录（v2/ 内执行）

- `pnpm test:unit`：4/4 通过（createVaporApp 挂载/props 默认值、disabled 阻断、
  v-model+emit+具名插槽经由 Vapor 宿主 SFC、unmount DOM 清理）
- `pnpm typecheck`（vue-tsc 含 .vue vapor SFC）：0 错误
- `pnpm probe:build`：dist/index.js 1.12kB(gzip 0.65)、style.css 0.08kB、d.ts 齐全
- `pnpm playground:build`：纯 Vapor 应用基线 JS 43.95kB / gzip 16.87kB（Q03 对比基线）
- `pnpm docs:build`（VitePress 2 alpha.21）：2.90s 成功
- `pnpm lint`：0 警告 0 错误；`pnpm format:check`：全部通过

## 阶段 0 收尾验证（已完成，2026-12-23）

7. **dev 起服真实浏览器实测：PASS**。playground 5100：标题渲染、count 按钮真实点击
   3 次递增至 "count: 3"、无错误覆盖层/控制台错误；docs 5200：首页（FitUI 2.0）、
   /components/ 与 /ai/ 占位页均正常加载、无错误。验证后服务已停止。
8. **unplugin-vue-components 32.1.0 对 Vapor 模板自动导入：不兼容（关键负面结论）**。
   最小夹具 `v2/tests/fixtures/auto-import-probe/`（非工作区包，从 v2 根执行
   `pnpm exec vite build --config tests/fixtures/auto-import-probe/vite.config.ts`）：
   app.vue（vapor）使用 `<FitProbe/>` 不手动 import，Components({ dirs:['src/components'] })。
   构建成功但 fit-probe.vue 未被打包（产物中类名 fit-autoimport-probe 出现 0 次），
   未压缩产物（--minify false --outDir dist-dev）证实组件仍走运行时解析：
   `createAssetComponent("FitProbe", { label: ... })`，无 __unplugin_components_ 注入。
   根因（源码核实）：unplugin 以 enforce:post 在编译产物上匹配
   `/_?resolveComponent\d*\("(.+?)"\)/`（dist/src-*.mjs resolveVue3），而 Vapor codegen
   （compiler-vapor dist L2684）生成 `createAssetComponent("Name", ...)`——组件名是
   字符串参数，不存在 resolveComponent("Name") 调用，正则永不命中，静默失败。
   → **P01 必须自研 Vapor 兼容自动导入**。推荐方向：enforce:pre 的 SFC 源码级
   transform——用 @vue/compiler-sfc parse 模板 AST，识别 Fit* 组件标签，向
   `<script setup>` 注入 import（compiler-vapor resolveSetupReference 命中后走
   createComponent 直连，dev/build 一致）。unplugin-vue-components 仅可用于 VDOM
   消费侧（如 VitePress 主题），不得作为 Vapor 按需加载方案。
   该夹具保留为 P01 的失败测试基线（TDD red）：验收 = 构建产物包含 fit-probe.vue
   代码且无 createAssetComponent("FitProbe") 运行时回退。
   另：`<template vapor>` 也是合法 vapor 标记（compiler-sfc L1464），模板-only SFC 可用。