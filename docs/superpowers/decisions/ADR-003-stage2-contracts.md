# ADR-003 — 阶段 2 公共契约冻结（C01 / D01 / D02）

状态：已冻结（Lead，阶段 2 派发前）。修改须经 Lead 并更新本文件。

## 1. DemoFrame ↔ Playground 消息协议

以 `v2/packages/shared/src/demo-protocol.ts` 为唯一事实源（事件名对齐计划 9.5）：

- iframe → 父：`demo:ready` / `demo:resize`（height）、`demo:error`（message）。
- 父 → iframe：`demo:update-props`（props）、`demo:update-theme`（theme）、`demo:reset`。
- 所有消息携带 `source:'fit-demo'`、`version:1`、`id`（示例 ID）。
- 接收方先校验 `event.origin`，再用 `isFitDemoMessage()` 校验结构；禁止执行消息中的代码。
- Playground 仅接受 `?parentOrigin=<origin>` 声明的来源消息；未声明时拒绝一切命令。
  DemoFrame 创建 iframe 时附加自身 origin 作为 `parentOrigin`。

## 2. 示例与演示 ID 约定

- 示例文件：`packages/{ui,ai}/src/<dir>/examples/<name>.vue`，`<script setup lang="ts" vapor>`，
  默认导出即示例组件；`component.meta.ts` 的 `examples: string[]` 列出名称。
- 演示 ID：基础组件 `core/<dir>/<name>`；AI 组件 `ai/<dir>/<name>`。
- Playground 路由（history 模式）：`/demo/<演示ID>`（通配路由），首页 `/` 为演示索引 + 主题切换。
- 初始主题：URL 查询 `?theme=light|dark`（缺省 light），供视觉基准与 iframe 使用。
- 示例源码展示：文档侧 `import.meta.glob` + `?raw` 按需读取，禁止首屏加载全部示例源码。

## 3. 文档组件 API（D01 实现并全局注册，C01 页面消费）

- `<DemoFrame demo="core/button/basic" title?="..." />`：iframe 嵌入 Playground
  （基址常量默认 `http://localhost:5100`，可配置），自动高度、错误态、来源校验。
- `<DemoPanel :controls="[...]" demo="..." />`：Props 调试面板。control 结构：
  `{ key, label, type: 'select'|'switch'|'text', options?: {label,value}[], default? }`，
  变更经 `demo:update-props` 发送；提供重置按钮（`demo:reset`）。
- 页面模板遵循计划 9.6 验收清单；不适用 API 分类显式标注"无"。
- C01 编写 `apps/docs/components/{button,icon,divider}.md`；其余 docs 文件归 D01。
  docs:build 与 DemoFrame↔Playground 真实联调由 Lead 在两者合并后验收。

## 4. 组件画廊夹具（Lead 骨架已就位）

- `v2/tests/fixtures/component-gallery/`：Vite Vapor 宿主，端口 `FIT_GALLERY_PORT ?? 5310`。
- C01 填充 `src/app.vue`：Button/Icon/Divider 样板矩阵（变体 × 尺寸 × 状态 × 明暗），
  提供主题切换控件 `data-testid="gallery-theme-toggle"`（切换根节点 data-fit-theme）。
- Playwright 已配置双 webServer（playground + gallery）。画廊侧 spec 必须：
  `test.use({ baseURL: 'http://localhost:' + (process.env.FIT_GALLERY_TEST_PORT ?? 5310) })`。

## 5. 阶段 2 端口分配（浏览器测试必须显式设置两个端口环境变量）

| 任务 | dev | FIT_TEST_PORT | FIT_GALLERY_TEST_PORT | 其他 |
|---|---|---|---|---|
| C01 | 5104 | 5314 | 5324 | — |
| D01 | 5105 | 5315 | 5325 | docs preview 5335（spec 内自启动） |
| D02 | 5106 | 5316 | 5326 | — |

Playwright 每次运行都会启动 playground + gallery 两个 webServer，端口取自上述环境变量。
同一 worktree 内禁止并发运行两个浏览器测试进程或 verify/test:package 进程。

## 6. 生成产物与视觉基准所有权

- 仅 C01 运行 `node internal/generators/bin/generate.mjs ui` 并提交 ui 侧再生成产物
  （index/full/style/theme/generated/resolver/vite）。D01/D02 禁改生成产物，只读消费。
- D02 负责 playground 接入 FitConfigProvider 主题后重生成 `tests/visual/theme-baseline.spec.ts`
  的 dark 基准（阶段 1 遗留：dark 与 light 像素一致），并断言明暗基准存在像素差异。
- C01 新增 `tests/visual/components/**`（画廊 light+dark 基准）；
  D02 拥有 `tests/visual/theme-baseline.spec.ts` 与既有 `tests/accessibility/playground.spec.ts`、
  `tests/e2e/smoke.spec.ts` 的更新权。

## 7. 依赖与公共文件纪律

- 禁止修改：pnpm-workspace.yaml、catalog、锁文件、v2/package.json、verify.mjs、
  playwright 配置、internal/testing、packages/shared、packages/theme、packages/composables。
  新外部依赖一律在交付报告申请，由 Lead 统一安装。
- `@fit-internal/icons` 为纯 SVG 数据模块包，零运行时依赖；图标逐个 ESM 导出，
  禁止默认全量导入（计划 6.5）。
- 浏览器测试需沙箱外执行（Playwright 写用户 profile 目录）；其余命令默认沙箱内。
