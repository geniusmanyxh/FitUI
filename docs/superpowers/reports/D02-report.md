# D02 交付报告：FitUI 2.0 独立 Vapor Playground

- 分支：`fit2/d02-playground`（worktree `.worktrees/d02`）
- 交付范围：`v2/apps/playground/`、`v2/tests/e2e/playground/`、`v2/tests/e2e/smoke.spec.ts`、`v2/tests/accessibility/playground.spec.ts`、`v2/tests/visual/theme-baseline.spec.ts`、`v2/tests/visual/__snapshots__/`
- 未合并、未推送；未改动锁文件、公共配置与 packages 源码。

## 里程碑提交

| SHA | 提交 | 内容 |
| --- | --- | --- |
| `38eae8d` | feat(playground): 实现独立 Vapor Playground 路由/主题/协议与演示索引 | apps/playground 全部源码（router/demos/theme/protocol/theme-toggle/app/main/index.html 防闪烁脚本）+ 3 个 e2e spec + smoke.spec.ts |
| `3da9169` | fix(playground): 主题切换按钮 aria-label 包含可见文本，满足 WCAG 2.5.3 | a11y 测试暴露的真实缺陷修复 |
| `0652542` | test(playground): 更新无障碍明暗两态用例（axe 断言 + WCAG AA 对比度） | tests/accessibility/playground.spec.ts |
| `2a15372` | test(visual): 重生成明暗视觉基准并增加像素差异证据（差异像素数 1296000） | tests/visual/theme-baseline.spec.ts + 明暗基准 PNG |

## 验收证据

### E2E（TDD 红→绿）

- 红：实现前运行 playground e2e，**16 failed**（3 spec × 用例，全部因应用缺失失败）。
- 绿：实现后 playground e2e **16/16 通过**；全量 `pnpm test:e2e` **228/228 通过**（5.6m，chromium/firefox/webkit × 4 视口）。
- 修复 aria-label 后回归 playground + smoke：**204/204 通过**（6.7m，12 个浏览器×视口项目）。
- 关键修复：`protocol.ts` 高度测量改用 `document.body.scrollHeight`（`documentElement.scrollHeight` 被视口 900 钳制，iframe 场景 resize 差值失真）。

### 无障碍（a11y-chromium，4/4 通过，17.6s）

- light/dark 各 2 例：axe-core 无 serious/critical 违规 + 标题与背景对比度满足 WCAG AA。
- 首跑发现真实缺陷：主题切换按钮 `aria-label="切换主题"` 不含可见文本「亮色/暗色」，触发 `label-content-name-mismatch(serious)`。
- 修复过程中的额外发现：axe 该规则先做 NFKD 归一化再**剔除括号内内容**（`removeParentheticals`），因此「切换主题（当前：亮色）」仍失败；最终采用无括号形式 `切换主题 当前亮色/暗色`（`3da9169`），e2e 的 `getByRole('button', { name: '切换主题' })` 子串匹配保持兼容。

### 视觉基准（visual-chromium 1440×900，3/3 通过）

- 旧快照明暗像素完全相同（主题未真实生效的历史遗留），已通过 `/?theme=light|dark` 导航 + `stabilizeForVisual` 重生成：
  - `tests/visual/__snapshots__/visual-chromium/playground-light.png`
  - `tests/visual/__snapshots__/visual-chromium/playground-dark.png`
- **像素差异证据**：第三例将两张基准 PNG 解码至 canvas 逐像素比对，测试输出 `明暗基准差异像素数: 1296000`（总像素 1440×900=1296000，即 100% 像素不同——页面背景整体换色），断言 `> 0` 通过。
- 重生成后以验证模式重跑 `pnpm test:visual`：3/3 通过（22.8s），基准稳定。

### 构建与门禁

- `pnpm --filter @fit-apps/playground build`：vite 8.4.5，45 模块，1.19s 成功；产物 `index.js` 77.72 kB（gzip 29.95 kB），明暗主题 CSS 独立分包。
- `pnpm exec oxfmt .` / `pnpm typecheck`（vue-tsc）/ `pnpm lint`（oxlint，0 警告 0 错误）/ `pnpm format:check`：全部通过。
- 每次浏览器测试后运行器对 `packages/ai/src/full.ts`、`packages/ai/src/generated/whitelist.ts` 的误改均已 `git checkout --` 恢复，未进入任何提交。

## 偏差与说明

1. **内部包引用方式**：apps/playground 以相对路径 `../../../packages/<pkg>/src/index` 引用内部包源码，而非包名导入——依赖冻结约束下不新增 workspace 依赖声明。
2. **错误示例用未知 ID**：错误态演示使用不存在的演示 ID 触发 `demo:error`，不修改 packages 内组件制造错误。
3. **URL 主题为会话级覆盖**：`?theme=` 优先于 localStorage 持久化选择，且不回写存储（与 e2e 断言一致）。
4. **ai 分组暂无示例**：首页 ai 分组显示「暂无示例」占位，待后续任务补充 AI 组件演示。
5. 父级通知的「阶段2 worktree 创建失败」与本任务无关：`.worktrees/d02` 已就绪并全程在其中工作。

## 评审后修复（3 项 minor，TDD 红→绿）

针对独立评审的 minor#1 / #5 / #3（#2 / #4 按任务卡不处理）：

### minor#1：parentOrigin 规范化（`src/protocol.ts`）

- 新增 `resolveParentOrigin(raw)`：`new URL(raw)` 解析，仅接受 `http:`/`https:` 并返回 `url.origin`；`'*'`、不可解析串（如 `abc`）或解析异常一律置 `null`，等同未声明——出站静默、入站拒绝。
- 修复前实测：`parentOrigin=*` 时 `demo:ready` 照常广播（`postMessage` 通配目标）；`parentOrigin=abc` 时 `postMessage` 抛 `SyntaxError` 导致应用白屏。
- 新增 e2e 2 例（`protocol.spec.ts`，`'*'`/`'abc'` 各一）：出站事件数 0、入站 `update-theme` 拒绝仍 light、未知 ID 错误态正常渲染且 `pageerror`/未处理 Promise 拒绝均为 0。

### minor#5：畸形转义路径回落首页（`src/router.ts`）

- `parseRoute` 对 `decodeURIComponent` 加 try/catch，URIError 时回落 `{ name: 'home' }`。
- 测试过程中的发现：整页加载 `/demo/%` 会被 vite dev server 以 404 空响应拒绝（服务器端 URI 解码失败，请求到不了应用），故用例改为先加载首页、再经 `pushState + popstate` 触发客户端路由解析——这才是 `parseRoute` 面对畸形转义的真实触发路径。旧实现下该用例捕获 `[URIError: URI malformed]`（RED 证据），修复后路由回落首页、无 pageerror。
- 新增 e2e 1 例（`routing.spec.ts`）。

### minor#3：嵌入模式防闪烁不读持久化（`index.html` + `src/theme.ts`）

- `index.html` 防闪烁脚本：`?theme=light|dark` 优先；否则仅在**未声明 `parentOrigin`** 时才走 localStorage（含 `system`）分支，嵌入模式缺省 light。
- 额外发现（仅改 index.html 不够）：`packages/composables` 的 `createThemeContext` 无论 `persist` 与否都会先读 localStorage（`persist` 只控制回写）。因此 `theme.ts` 同步修复：`initialTheme = urlTheme ?? (embedded ? 'light' : null)`，嵌入且无 `?theme` 时显式覆盖为 light（`persist=false` 不回写存储）。未改动 packages 源码。
- 新增 e2e 1 例（`theme.spec.ts`）：预置 `fit-theme=dark` 后嵌入访问，断言最终 `data-fit-theme=light` 且 MutationObserver 记录的主题历史为 `['light']`（无暗色闪烁帧）。

### 修复后验证（实际命令与结果）

- RED：新增 4 例全部因行为缺失失败（`'*'` 仍发 ready / `'abc'` SyntaxError 白屏 / URIError pageerror / 嵌入误用持久化 dark），旧 17 例通过。
- GREEN：`pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 tests/e2e/playground tests/e2e/smoke.spec.ts` → **21/21 通过**（28.2s）。
- a11y：同前缀 `--project=a11y-chromium tests/accessibility/playground.spec.ts` → **4/4 通过**（15.1s）。
- 视觉：`pnpm test:visual` 验证模式 → **3/3 通过**（13.9s），输出 `明暗基准差异像素数: 1296000`，基准 PNG 未重生成、无 git 变更。
- `pnpm lint`（0 警告 0 错误）/ `pnpm typecheck` / `pnpm --filter @fit-apps/playground build`（952ms，index.js 77.92 kB，gzip 30.03 kB）全部通过。
- `pnpm exec oxfmt` 已格式化全部改动文件；`pnpm format:check` 仅剩基线既有的 `packages/ai/src/full.ts`、`packages/ai/src/generated/whitelist.ts` 两处偏差（不属本任务范围，未修）。
- 本轮浏览器测试运行器未误改 packages/ai 文件；测试端口 5316/5326 已确认释放。

## 阻塞

无。