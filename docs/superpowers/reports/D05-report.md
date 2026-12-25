# D05 报告 — 在线主题编辑器

- 分支：`fit2/d05-theme-editor`（worktree `.worktrees/d05`）
- 基线：`fd92a40`（fit2/integration 阶段5B启动提交）
- 任务卡：`docs/superpowers/tasks/D05.md`
- 验收：documentation / browser-verified / unit-tests

## 交付物

| 交付项 | 位置 |
| --- | --- |
| 编辑器纯逻辑模型（变量生成/序列化/props 组装） | `v2/apps/docs/.vitepress/theme/theme-editor/theme-model.ts` |
| 编辑器组件（控制面板 + 五 DemoFrame 预览） | `v2/apps/docs/.vitepress/theme/theme-editor/ThemeEditor.vue` |
| 编辑器样式 | `v2/apps/docs/.vitepress/theme/theme-editor/theme-editor.css` |
| 全局注册（仅 enhanceApp 追加 ThemeEditor） | `v2/apps/docs/.vitepress/theme/index.ts` |
| 编辑器页面（替换 D01 占位） | `v2/apps/docs/theme/editor.md` |
| 纯逻辑单测（19 用例） | `v2/tests/unit/theme-editor.test.ts` |
| e2e（9 用例 × 12 项目） | `v2/tests/e2e/docs/d05.spec.ts` |
| 门禁证据 | `v2/gate-logs/d05-*.log`（git add -f） |

## 五个实时预览演示 ID

`core/button/basic`、`core/input/basic`、`core/card/basic`、`core/dialog/basic`、`core/table/basic`（均为阶段4已合并演示，Playground glob 注册表可达）。

Dialog 触发方式：演示内「打开对话框」按钮（`data-testid="dlg-basic-open"`）；自定义品牌色经 `primaryColor` prop 同步到 Teleport 浮层（e2e 实证确认钮计算背景色）。

## 协议载荷使用清单（未私改证据）

冻结协议 `packages/shared/src/demo-protocol.ts` 与 playground 路由/协议源码零改动（`git diff` 仅含允许路径）。使用的既有事件：

| 事件 | 载荷 | 用途 |
| --- | --- | --- |
| `demo:update-theme` | `{ theme: 'light' \| 'dark' }` | 明暗切换同步五演示（playground setTheme 写 html `data-fit-theme`） |
| `demo:update-props` | `{ style: Record<--fit-*, string> }`（Dialog 自定义品牌时追加 `primaryColor`） | CSS 变量集经 Vue attrs fallthrough 合并到演示根元素 |
| `demo:reset` | 无 | 重置演示内部状态；随后显式补发默认明暗与默认变量（reset 不触发 data-status 变化） |

**Lead 决策项（协议载荷不足的处置）**：`demo:update-theme` 载荷仅 `{theme}`，无法携带 CSS 变量。未新造事件、未改协议，改用既有 `demo:update-props` 的 `style` 承载变量集（全库组件无 `inheritAttrs:false`，fallthrough 已核实并经 e2e 跨 frame 计算样式实证）。

## 设计要点与已知边界

- 品牌四变量（`--fit-color-primary/-hover/-active/--fit-color-on-primary`）仅在自定义品牌色时生成，经 `derivePrimaryPalette(brand, mode)` 派生；默认品牌跟随明暗语义（dark 默认 primary `#2dd4bf`）。导出文件恒含品牌四变量（默认品牌取当前明暗语义默认主色，保证自包含且与预览一致）。
- **尺寸边界**：冻结协议无法下发 size 上下文，演示组件默认 md 档；编辑器将所选档位高度（28/36/44）写入 `--fit-control-height-md`。sm/lg 档组件不在预览中体现（页面已说明）。
- **圆角联动**：`--fit-radius-sm=max(0,r-2) / md=r / card=r+4 / dialog=r+6`，r 钳制 0..16 取整。
- **Teleport 边界**：圆角/高度变量作用域为演示根元素；Dialog 浮层脱离该子树，仅经 `FitConfigProvider.primaryColor → teleportProps` 继承品牌四变量（页面与 e2e 均披露/实证）。
- 编辑器明暗不回写站点主题；站点顶栏明暗经 `watch(isDark)` 单向同步到编辑器。初始 state 恒 light 与 SSR 一致，`onMounted` 再同步，避免水合不一致。
- ready 前命令会丢：`MutationObserver` 监听各 `.fit-demo-frame` 的 `data-status`，变 ready 时补发全量状态；卸载清理 observer/计时器。
- 复制失败降级 1.5s flash（D01 copySource 先例）；导出 Blob + a[download] + revoke，文件名 `fit-theme-<mode>.css`。

## 门禁结果（v2 下执行）

| 门禁 | 结果 | 证据 |
| --- | --- | --- |
| `pnpm lint` | 0 warnings / 0 errors（621 files） | `gate-logs/d05-lint.log` |
| `pnpm format:check` | 769 files 全部符合 | `gate-logs/d05-format-check.log` |
| `pnpm typecheck` | vue-tsc 通过（exit 0） | `gate-logs/d05-typecheck.log` |
| `pnpm test:unit` | 67 files / 965 tests 全通过（含新增 19） | `gate-logs/d05-test-unit.log` |
| `pnpm docs:build` | SSR 构建成功（14.53s） | `gate-logs/d05-docs-build.log` |
| e2e 全矩阵（d05 + docs/d03/d04 回归，12 项目） | **324 passed / 0 failed**（25.2m，exit 0） | `gate-logs/d05-e2e-full-matrix.log` |

e2e 环境：`FIT_TEST_PORT=5364 FIT_GALLERY_TEST_PORT=5374`，docs preview 5359；真实 playground webServer（不 route 假演示）；沙箱外、同 worktree 串行、先查端口 LISTENING。

### TDD 证据

先红：`vitest run tests/unit/theme-editor --project unit` → `Failed to resolve import .../theme-model`（模块尚不存在）。后绿：实现 theme-model.ts 后 19/19 通过。

### e2e 调试记录（测试侧稳定化，非产品缺陷）

1. **Windows Chromium 剪贴板行尾补空格**：`clipboard.readText()` 读回每行末尾多 4 空格（CF_UNICODETEXT 转换 quirk）。比较前对两侧做行尾空白/CRLF 归一化，内容仍逐行一致断言。
2. **Chromium 视口外跨源 iframe 节流**：首轮全矩阵 6 失败（chromium-laptop-1280 / mobile-390 的品牌色/明暗/重置）。诊断实证：变量已更新（`--fit-color-primary` 计算值正确）但 `background-color` 带 transition，offscreen iframe 动画帧不推进，计算样式停旧值。修复：`gotoEditor` 向五演示注入 `transition/animation: none` 稳定化样式，断言仍是最终计算样式。修复后两项目 6/6 通过，全矩阵最终轮全绿。

## 两轮自检

- **第一轮**：`git diff` 复核——仅允许路径改动（editor.md / index.ts 注册 / theme-editor 新目录 / 两测试文件）；协议、playground、锁文件、根配置、playwright.config.ts、他人文档零改动。TDD 红→绿证据留存。
- **第二轮**：全矩阵最终轮 324/324 全绿（`d05-e2e-full-matrix.log`）；关键门禁复跑全过——lint 0/0（`d05-round2-lint.log`）、format:check 769 files（`d05-round2-format.log`）、typecheck exit 0（`d05-round2-typecheck.log`）、定向单测 19/19（`d05-round2-unit.log`）。

## 偏差清单

1. 变量集经 `demo:update-props` style 下发（协议载荷不足的最小处置，未私改协议）——需 Lead 知悉。
2. 尺寸调整映射到 `--fit-control-height-md`（协议无法下发 size 上下文）；sm/lg 档组件预览不体现。
3. Teleport 浮层不继承圆角/高度变量，仅品牌四变量（组件库既有 teleportProps 行为，未改组件源码）。
4. e2e 两处 Chromium quirk 的测试侧稳定化（剪贴板行尾归一化 / 演示内禁过渡），不影响产品代码。
5. 编辑器明暗与站点明暗为单向同步（站点→编辑器），编辑器不回写站点主题。
