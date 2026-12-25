# D05 报告 — 在线主题编辑器

- 分支：`fit2/d05-theme-editor`（worktree `.worktrees/d05`）
- 基线：`fd92a40`（fit2/integration 阶段5B启动提交）
- 任务卡：`docs/superpowers/tasks/D05.md`
- 验收：documentation / browser-verified / unit-tests

## 交付物

| 交付项                                         | 位置                                                          |
| ---------------------------------------------- | ------------------------------------------------------------- |
| 编辑器纯逻辑模型（变量生成/序列化/props 组装） | `v2/apps/docs/.vitepress/theme/theme-editor/theme-model.ts`   |
| 编辑器组件（控制面板 + 五 DemoFrame 预览）     | `v2/apps/docs/.vitepress/theme/theme-editor/ThemeEditor.vue`  |
| 编辑器样式                                     | `v2/apps/docs/.vitepress/theme/theme-editor/theme-editor.css` |
| 全局注册（仅 enhanceApp 追加 ThemeEditor）     | `v2/apps/docs/.vitepress/theme/index.ts`                      |
| 编辑器页面（替换 D01 占位）                    | `v2/apps/docs/theme/editor.md`                                |
| 纯逻辑单测（19 用例）                          | `v2/tests/unit/theme-editor.test.ts`                          |
| e2e（9 用例 × 12 项目）                        | `v2/tests/e2e/docs/d05.spec.ts`                               |
| 门禁证据                                       | `v2/gate-logs/d05-*.log`（git add -f）                        |

## 五个实时预览演示 ID

`core/button/basic`、`core/input/basic`、`core/card/basic`、`core/dialog/basic`、`core/table/basic`（均为阶段4已合并演示，Playground glob 注册表可达）。

Dialog 触发方式：演示内「打开对话框」按钮（`data-testid="dlg-basic-open"`）；自定义品牌色经 `primaryColor` prop 同步到 Teleport 浮层（e2e 实证确认钮计算背景色）。

## 协议载荷使用清单（未私改证据）

冻结协议 `packages/shared/src/demo-protocol.ts` 与 playground 路由/协议源码零改动（`git diff` 仅含允许路径）。使用的既有事件：

| 事件                | 载荷                                                                           | 用途                                                                              |
| ------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `demo:update-theme` | `{ theme: 'light' \| 'dark' }`                                                 | 明暗切换同步五演示（playground setTheme 写 html `data-fit-theme`）                |
| `demo:update-props` | `{ style: Record<--fit-*, string> }`（Dialog 自定义品牌时追加 `primaryColor`） | CSS 变量集经 Vue attrs fallthrough 合并到演示根元素                               |
| `demo:reset`        | 无                                                                             | 重置演示内部状态；随后显式补发默认明暗与默认变量（reset 不触发 data-status 变化） |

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

| 门禁                                           | 结果                                       | 证据                                |
| ---------------------------------------------- | ------------------------------------------ | ----------------------------------- |
| `pnpm lint`                                    | 0 warnings / 0 errors（621 files）         | `gate-logs/d05-lint.log`            |
| `pnpm format:check`                            | 769 files 全部符合                         | `gate-logs/d05-format-check.log`    |
| `pnpm typecheck`                               | vue-tsc 通过（exit 0）                     | `gate-logs/d05-typecheck.log`       |
| `pnpm test:unit`                               | 67 files / 965 tests 全通过（含新增 19）   | `gate-logs/d05-test-unit.log`       |
| `pnpm docs:build`                              | SSR 构建成功（14.53s）                     | `gate-logs/d05-docs-build.log`      |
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

## 评审修复（Lead 裁决：minor-1/2/3 修复，minor-4 披露）

独立评审判决 **ACCEPTED**（0 major / 4 minor，`D05-review.md`，提交 `9149d44`）。按 Lead 裁决处置如下。

### minor-1：导出 blob URL 卸载即 revoke（已修复）

`ThemeEditor.vue` 新增 `pendingExportUrl` 持有最近一次导出的 blob URL：`exportCss` 记录该 URL，1s 延时 revoke 执行后置空；`onBeforeUnmount` 在 `clearTimeout(exportTimer)` 的同时同步 `URL.revokeObjectURL(pendingExportUrl)`，杜绝导出后 1s 内 SPA 导航离开导致 revoke 永不执行的泄漏。既有导出行为（Blob + a[download] + 1s 延时 revoke、文件名 `fit-theme-<mode>.css`）不变。修复 diff：

```diff
@@ let exportTimer: ReturnType<typeof setTimeout> | null = null
+// 最近一次导出的 blob URL：卸载时同步 revoke，避免导出后 1s 内离开页面导致泄漏。
+let pendingExportUrl: string | null = null
@@ function exportCss()
   if (exportTimer !== null) clearTimeout(exportTimer)
-  exportTimer = setTimeout(() => URL.revokeObjectURL(url), 1000)
+  pendingExportUrl = url
+  exportTimer = setTimeout(() => {
+    URL.revokeObjectURL(url)
+    pendingExportUrl = null
+  }, 1000)
@@ onBeforeUnmount(() => {
   if (exportTimer !== null) clearTimeout(exportTimer)
+  if (pendingExportUrl !== null) {
+    URL.revokeObjectURL(pendingExportUrl)
+    pendingExportUrl = null
+  }
```

导出用例复跑证据见下方验证表（复制/导出定向 36/36 + 全矩阵最终复跑）。

### minor-2：删除临时诊断日志（已删除）

`git rm v2/gate-logs/d05-diag.log`：diag-temp（临时诊断 spec，源码已删）的调试 dump，超出 §7 门禁证据归档边界；其证明的节流结论已由 `d05-e2e-throttle-fix.log` 与全矩阵绿覆盖。其余 gate-logs 零触碰。

### minor-3：尺寸披露措辞修正（已修正）

`editor.md:12`「演示组件默认 md 档」改为精确表述：未显式指定 size 的实例默认 md 档；md 档实例（含显式 `size="md"`）随调整变化；显式指定 sm / lg 的实例不受尺寸调整影响。较评审建议措辞更精确一档：`packages/ui/src/input/style/index.css:123` 注明「md 即基样式」，显式 `size="md"` 仍读基样式的 `--fit-control-height-md`，故「显式 size 实例均不受影响」不成立，仅显式 sm / lg 不受影响。仅改该处文案，无其他改动。

### minor-4：TDD 红证据缺口（披露，不补造）

§TDD 证据所述先红（`Failed to resolve import .../theme-model`）的红跑日志未随 gate-logs 归档，红态无法从仓库追溯复核，本节如实披露该证据留存纪律缺口，不补造红证据。绿证据充分：`d05-test-unit.log`（67 files / 965 tests）、`d05-round2-unit.log`（定向 19/19），并经 Lead 复跑（`lead-d05-rerun.log`）与独立评审复跑（评审报告第六节）双独立证实测试真实有效。后续任务红跑日志随 gate-logs 一并归档。

### 修复后验证（实际执行，cwd v2/，LANG/LC_ALL=en_US.UTF-8）

| 验证                                                          | 结果                                                       |
| ------------------------------------------------------------- | ---------------------------------------------------------- |
| `pnpm exec vitest run tests/unit/theme-editor --project unit` | exit 0，**19/19 passed**（25.30s）                         |
| `pnpm docs:build`                                             | exit 0（12.87s，死链零容忍）                               |
| 复制/导出定向 e2e（`-g '复制\|导出'`，3 用例 × 12 项目）      | **36/36 passed**（5.0m，exit 0）                           |
| d05 全矩阵最终复跑（9 用例 × 12 项目）                        | **108/108 passed**（9.6m，0 failed / 0 flaky / 0 skipped） |
| `pnpm lint`                                                   | exit 0，0 warnings / 0 errors（621 files）                 |
| `pnpm format:check`                                           | exit 0（769 files；改动文件先经 oxfmt 格式化）             |
| `pnpm typecheck`                                              | exit 0（vue-tsc）                                          |

e2e 环境同前：`FIT_TEST_PORT=5364 FIT_GALLERY_TEST_PORT=5374`，docs preview 5359 spec 自管，沙箱外真实浏览器，跑前 netstat 确认 5364/5374/5359 无 LISTENING，未用 --update-snapshots；全矩阵产物 `test-results/.last-run.json` status=passed / failedTests=[]，复跑后 netstat 复核三端口零残留监听。

状态：评审 ACCEPTED；minor-1/2/3 已修复、minor-4 已披露，待 Lead 合并（偏差① update-props style 处置的合并追认项不变）。
