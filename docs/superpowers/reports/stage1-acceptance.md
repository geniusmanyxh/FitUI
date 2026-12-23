# 阶段 1 验收报告 — 构建 / 主题 / 测试三大基座

结论：**ACCEPTED**。三任务两轮独立评审通过，串行集成完成，全量门禁 14/14 PASS。

## 交付与集成

| 任务 | 分支@SHA | 合并提交 | 评审 |
| --- | --- | --- | --- |
| P02 主题系统 | fit2/p02-theme@f68e3f3 | 2f36f72 | P02-review.md |
| P03 测试系统 | fit2/p03-testing@2e50893 | 6e13d4e | P03-review.md |
| P01 构建系统 | fit2/p01-build@19cb7d9 | 186327b | P01-review.md |

合并顺序 P02 → P03 → P01（--no-ff，无冲突）。冻结契约见 ADR-002。

## Lead 集成接线

- scripts：build:ui/build:ai（internal/build/bin）、test:package/test:treeshake、
  test:e2e/test:visual/test:a11y（Playwright 经 @fit-internal/testing）。
- verify.mjs 扩展为 14 步全量门禁。
- ui/ai：构建 devDeps（vue-tsc/typescript/plugin-vue/compiler-sfc）、
  src/style/theme.css 聚合 @fit-internal/theme/styles、tsconfig.build.json。
- config-provider：跨包相对导入改 workspace 包名；meta 对齐 FitComponentMeta。
- 内部私有包（theme/composables）以 devDependencies 内联进发布产物（ADR-002 第4节）。

## 集成期缺陷修复（均有复验）

1. vue 全链 alias 沿依赖链解析 + 版本断言：根治 pnpm 隐藏提升命中 docs 侧 vue 3.5
   副本导致的双运行时混用（withTransitionEnabled is not a function）。
2. build.mjs/generate.mjs 默认根路径少一层目录。
3. 空 AI 包生成器输出 `export {}` 与 `_app`（TS2306 / no-unused-vars）。
4. 消费侧 vite 构建固定 NODE_ENV=production（__file 泄漏）。
5. 门禁进程串行纪律：消费夹具缓存进程共享，禁止并发 verify（ADR-002 第5.6节）。

## 全量门禁实测（verify 14/14 PASS）

lint · format:check · typecheck · test:unit 86/86 · build:ui · build:ai ·
test:package 48/48 · test:treeshake 8/8 · probe:build · playground:build ·
docs:build · test:e2e 36/36（chromium/firefox/webkit × 4 视口）·
test:visual 2/2 · test:a11y 2/2。

浏览器测试须沙箱外运行（Playwright 写用户 profile/IME 目录）。

## 遗留与下一阶段输入

- dark 视觉基准当前与 light 像素一致：D02 接 FitConfigProvider 后重生成（阶段 2 验收项）。
- C01 样板验收后冻结组件开发参考；D01 基础/AI 导航隔离为验收项。
- p01/p02/p03 worktree 于本报告提交后回收。
