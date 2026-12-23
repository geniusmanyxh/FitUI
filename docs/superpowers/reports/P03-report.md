# P03 交付报告 — 测试系统（Vitest 项目化 / Vapor 宿主 / Playwright / 视觉 / 无障碍）

- 角色：Agent C（测试及质量工程师）
- 分支：`fit2/p03-testing`
- 基准 SHA：`303c9a4aea1ea4c5fec0a3a5f50c821203b22828`
- 实现 tip SHA：`c55bd5e`（本报告提交后为分支 tip，见 `git log`）
- 状态：**READY_FOR_REVIEW**（附 1 项基线既有阻塞说明，见「风险与阻塞」第 1 条，非 P03 引入、超出 P03 权限）

---

## 1. 验收逐项证据

所有命令均在 worktree `H:\MyCodeSpace\FitUI\.worktrees\p03\v2` 内执行，环境 `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8`。

### 1.1 vapor-test-host（Vapor 测试宿主）

- 实现：`internal/testing/src/mount.ts`（真实 `createVaporApp`，非私有实例结构）。
- 宿主自测：`tests/unit/testing-host/`（mount 8 / events 5 / contrast 4）。
- 命令：`pnpm test:unit`
- 输出（节选）：
  ```
  ✓ unit tests/unit/testing-host/mount.test.ts   (8 tests)
  ✓ unit tests/unit/testing-host/events.test.ts  (5 tests)
  ✓ unit tests/unit/testing-host/contrast.test.ts(4 tests)
  ✓ unit tests/unit/vapor-probe.test.ts          (4 tests)
  Test Files  4 passed (4)
       Tests  21 passed (21)
  ```
- TDD：实现前先写失败测试，红（17 failed | 4 passed）→ 绿（21/21）。

### 1.2 vitest-projects-coverage（项目化 + 覆盖率）

- 实现：`vitest.config.ts` projects（unit 扫 `packages/*/src/**/__tests__/**/*.test.ts` + `tests/unit/**/*.test.ts`），保留 jsdom / maxWorkers=2 / vue+@vue 全链 esm-bundler alias + deps.inline（ADR-001 第 2 条未回退，且增强）。
- 命令：`pnpm test:coverage`
- 输出（节选，退出码 0）：
  ```
  File         | % Stmts | % Branch | % Funcs | % Lines
  All files    |   97.63 |    88.88 |     100 |   99.05
   contrast.ts |     100 |    93.33 |     100 |     100
   events.ts   |   96.77 |    84.21 |     100 |   96.15
   mount.ts    |    97.1 |    88.88 |     100 |     100
   theme.ts    |     100 |      100 |     100 |     100
  COVERAGE_EXIT=0
  ```
- 阈值 Statements/Lines/Functions=90、Branches=85 全部达标。
- 覆盖率排除（仅限非业务逻辑，逐项注释于配置）：`**/__tests__/**`、`**/examples/**`、`**/*.d.ts`、`**/types.ts`、`**/component.meta.ts`、`packages/*/src/index.ts`（生成 barrel）、`internal/testing/src/playwright/**`（浏览器侧助手，由 Playwright 套件覆盖）。
- 说明：`internal/testing/src/index.ts` 为纯 re-export barrel，v8 统计为 0%，不影响总体达标。

### 1.3 playwright-3-browsers + 1.4 viewport-matrix

- 实现：`playwright.config.ts`（re-export 自 `internal/testing/src/playwright/config.ts`）。chromium/firefox/webkit × 4 视口（1440×900 / 1280×800 / 768×1024 / 390×844）= 12 个 e2e 项目 + `visual-chromium` + `a11y-chromium`；workers=1；webServer 以 `FIT_TEST_PORT??5303` strictPort 起 playground。
- 浏览器安装：`pnpm --filter @fit-internal/testing exec playwright install chromium firefox webkit`（根目录无 playwright bin，故用 `--filter`）。三浏览器均装成功：`chromium-1260 / firefox-1589 / webkit-2413`。
- 命令：`pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts`
- 输出（节选）：
  ```
  [1/40] [chromium-desktop-1440] › tests/e2e/fixture-host.spec.ts ...
  ...
  [39/40] [a11y-chromium] › tests/accessibility/playground.spec.ts:7 无 serious/critical
  [40/40] [a11y-chromium] › tests/accessibility/playground.spec.ts:13 对比度 WCAG AA
    40 passed (1.4m)
  ```
- 全量 40/40：36 e2e（3 浏览器 × 4 视口 × 3 用例）+ 2 visual + 2 a11y。chromium/firefox/webkit 全通过，无需 Lead 补跑。

### 1.5 visual-baseline-tools（视觉基准）

- 实现：`internal/testing/src/playwright/visual.ts`（`stabilizeForVisual` 关动画/等字体/设主题，`expectVisualBaseline` maxDiffPixelRatio=0.002，fullPage）；视口由 `visual-chromium`=1440×900 固定。
- 基准 PNG（已提交）：
  - `tests/visual/__snapshots__/visual-chromium/playground-light.png`
  - `tests/visual/__snapshots__/visual-chromium/playground-dark.png`
- 生成命令：`... playwright test --config=../../playwright.config.ts --project=visual-chromium --update-snapshots` → `2 passed`，写入上述 2 个快照。
- 比对复跑（非更新模式）：`--project=visual-chromium --project=a11y-chromium` → `4 passed`。
- 注释已声明「禁止把批量更新快照当修复手段」。
- 注：playground 当前无暗色样式（P02 并行），dark 基准先按 `data-fit-theme` 约定建立，两张 PNG 现阶段像素一致；P02 暗色令牌落地后需重新生成 dark 基准。

### 1.6 axe-tools（无障碍）

- 实现：`internal/testing/src/playwright/a11y.ts`（注入 `axe-core/axe.min.js`，`expectAccessible` 禁未处理 serious/critical）；对比度辅助 `internal/testing/src/contrast.ts`（`meetsContrast`，WCAG 相对亮度，text 4.5:1 / large·ui 3:1）。
- 示例：`tests/accessibility/playground.spec.ts`（axe 全页断言 + 真实渲染标题/背景对比度）。
- 证据：a11y-chromium 2 用例通过（见 1.3 输出 [39/40]、[40/40]）。

### 1.7 fixture-management（夹具）

- 既有 `tests/fixtures/vapor-probe`、`tests/fixtures/auto-import-probe` 未改动；vapor-probe 4 条用例断言原样通过（见 1.1）。
- 新增测试宿主页面：`tests/e2e/fixtures/static-host.html`，经 vite `/@fs/` 服务，`fixture-host.spec.ts` 验证交互与 `data-fit-theme` 暗色切换（3 浏览器 × 4 视口全过）。

### 1.8 self-tests-pass（门禁）

- `pnpm lint`：`Found 0 warnings and 0 errors.`（45 files）
- `pnpm typecheck`：`vue-tsc --noEmit -p tsconfig.json` 通过（含 playwright 助手与根配置）。
- `pnpm test:unit`：21/21。
- `pnpm exec oxfmt --check <P03 范围>`：`All matched files use the correct format.`（21 files）。
- `pnpm format:check`（全仓）：**失败，但属基线既有问题**，详见「风险与阻塞」第 1 条。P03 自身文件全部通过。

---

## 2. mountVapor API 签名（C01+ 全体使用）

```ts
function mountVapor(Component: VaporComponent, options?: MountVaporOptions): VaporMountResult

interface MountVaporOptions {
  props?: Record<string, unknown> // on* 键视为事件处理器，与 emitted 同时生效
  attrs?: Record<string, unknown> // 单根组件自动透传到根元素
  slots?: Record<string, VaporSlotInput> // default + 具名；VaporSlotInput = string | VaporComponent | (() => Block)
  provide?: Record<string | symbol, unknown> // 应用级 provide，支持 Symbol
  theme?: 'light' | 'dark' | 'system' // 容器 data-fit-theme 约定
  attachTo?: HTMLElement // 默认 document.body
}

interface VaporMountResult {
  container: HTMLElement
  setProps: (props: Record<string, unknown>) => Promise<void> // 合并更新并等待渲染；支持全部声明 prop 键
  rerender: () => Promise<void>
  emitted: () => Record<string, unknown[][]> // 事件名 → 每次触发参数数组；含受控 update:*
  unmount: () => void // 卸载并移除容器，触发清理钩子
}
```

事件工具（`internal/testing/src/events.ts`）：

```ts
trigger(el: Element, type: string, init?: Record<string, unknown>): Promise<void>
click(el: Element): Promise<void>
pressKey(el: Element, key: string, init?: Record<string, unknown>): Promise<void>
typeText(input: HTMLInputElement | HTMLTextAreaElement, value: string): Promise<void>
compositionType(input: HTMLInputElement | HTMLTextAreaElement, text: string): Promise<void> // IME 整段上屏
```

主题/对比度：`setTheme(el, mode)`、`contrastRatio(fg, bg)`、`meetsContrast(fg, bg, level?: 'text'|'large'|'ui')`。
浏览器侧（`@fit-internal/testing` 的 `src/playwright`）：`stabilizeForVisual`、`expectVisualBaseline`、`injectAxe`、`runAxe`、`seriousOrCritical`、`expectAccessible`。

---

## 3. scripts 接线清单（Lead 集成时写入 v2/package.json，P03 禁改）

根目录无 playwright bin（pnpm 严格隔离），统一经 `--filter @fit-internal/testing exec` 调用，`--config` 指向根配置：

```jsonc
{
  "scripts": {
    "test:unit": "vitest run", // 已有
    "test:coverage": "vitest run --coverage", // 已有
    "test:e2e": "pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts",
    "test:visual": "pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=visual-chromium",
    "test:a11y": "pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium",
  },
}
```

可选改进（二选一，便于规范裸导入）：

- 在根 `package.json` devDependencies 增加 `@playwright/test`（catalog 引用）与 `@fit-internal/testing: workspace:*`；或
- 维持 `--filter` 方式（当前已验证可用）。

---

## 4. 依赖变更

**无。** `@playwright/test`、`axe-core` 已在 catalog 且为 `internal/testing` 既有 devDependencies；未新增/修改任何依赖，`pnpm-lock.yaml` 零变更（`git diff 303c9a4..HEAD` 不含锁文件）。

---

## 5. 风险与阻塞

1. **【基线既有，超出 P03 权限】全仓 `pnpm format:check` 失败（51 个文件）。**
   - 根因（评审后更正）：基线 blob 实为 **LF**（`git ls-files --eol` 显示 `i/lf w/crlf`），**CRLF 仅存在于历史 checkout 的工作区**（Windows 换行转换），并非"以 CRLF 提交"；oxfmt 0.84.0 按工作区内容检查故报失败。Lead 已在集成分支提交 `.gitattributes`（`* text=auto eol=lf`）统一行尾策略，重新 checkout 后该失败即消除。P03 新文件全 LF。
   - 证据：这 51 个文件均未被 P03 修改（`git status` 干净），故其磁盘内容==基线内容，即**基线本身 format:check 失败**；P03 范围 21 文件 `oxfmt --check` 全部通过。
   - 被标记文件绝大多数在 P03 allowed_paths 之外且属禁改项（`apps/*`、`packages/*`、`internal/build|generators|config`、`scripts/*`、`tests/fixtures/*`、`package.json`、`pnpm-workspace.yaml`、`tsconfig.json`、`.oxfmtrc.json` 等）。P03 无法在权限内修复。
   - 处置进展：Lead 已在集成分支提交 `.gitattributes`（`* text=auto eol=lf`）；合并后各 worktree 重新 checkout 即可获得 LF 工作区，全仓 format:check 失败随之消除，无需逐文件改写 blob。
2. **暗色视觉基准待 P02 校准**：playground 暂无暗色样式，dark 基准按 `data-fit-theme` 约定先行建立（与 light 像素一致）；P02 暗色令牌落地后需重生成 dark 基准并校准主题机制。
3. **tests/ 裸导入 `@playwright/test` 不可解析**（pnpm 隔离）：现经 `internal/testing/src/playwright/index.ts` barrel 相对导入规避（已验证）。Lead 按第 3 节接入根 devDeps 后可切换规范裸导入。
4. **浏览器下载环境**：默认 CDN 在本环境极慢（~20KB/s）；改用 `PLAYWRIGHT_DOWNLOAD_HOST=https://cdn.npmmirror.com/binaries/playwright` 镜像后三浏览器均快速装成功。安装需写入 `%LOCALAPPDATA%\ms-playwright`（沙箱外），该步骤在关闭沙箱下执行。Lead/CI 复现时建议沿用镜像变量。

---

## 6. 提交列表（基准 303c9a4 之后）

| SHA        | 说明                                                                  |
| ---------- | --------------------------------------------------------------------- |
| `7a0383d`  | feat(testing): vitest 项目化与 v8 覆盖率阈值                          |
| `641b02d`  | feat(testing): Vapor 测试宿主 mountVapor 与事件/主题/对比度工具及单测 |
| `c55bd5e`  | feat(testing): Playwright 三浏览器视口矩阵、视觉基准与无障碍工具      |
| （本报告） | docs(report): P03 交付报告                                            |

变更文件 23 个，全部位于 allowed_paths；含 2 张基准 PNG；未触碰锁文件 / package.json / tsconfig / workspace yaml / packages 源码 / internal/build|generators。

---

## 7. 测试数字汇总

- 单测：**21/21**（mount 8 / events 5 / contrast 4 / vapor-probe 4），4 文件。
- 覆盖率：Stmts **97.63** / Branch **88.88** / Funcs **100** / Lines **99.05**（阈值 90/85/90/90，退出码 0）。
- Playwright 全量：**40/40**（36 e2e + 2 visual + 2 a11y），3 浏览器 × 4 视口，1.4m。
- lint 0 错 0 警；typecheck 通过；P03 范围格式检查通过。
