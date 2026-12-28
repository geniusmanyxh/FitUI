# B04 交付报告 — FitUpload 文件上传

## 一、任务信息

| 项目     | 内容                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| 任务编号 | B04（FitUI 2.0 Beta.1，基础组件能力补齐）                                                |
| 分支     | `fit2/b04-upload`                                                                        |
| worktree | `F:/CodeSpace/FitUI/.worktrees/b04`                                                      |
| 基准 SHA | `1333298dd78c37576eaeef393183fef235c3d27a`（`fit2/b00-integration` 验收 tip，含 B01–B03 合并） |
| 代码提交 | `8dbe50e15bc93f3afe85ad95686d8f5b4009f40b`（`feat(upload): 新增 FitUpload 文件上传组件与 locale 文案`） |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 `git log` 与 Captain 最终回复）                    |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-009 §4/§5、`docs/superpowers/tasks/B04.md`、升级方案 §5.1/5.3/5.4 |
| 状态     | `READY_FOR_REVIEW`                                                                       |

## 二、问题复现（TDD 红证据）

B04 目标：新增 `FitUpload` 文件上传组件（文件列表、拖拽、多选、数量/大小/类型限制、自定义上传方法、进度、取消、重试、移除、Form 集成、明暗主题与 reduced-motion），并新增 `FitUploadLocaleMessages`（zh-CN/en-US）。实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/upload/__tests__/upload.test.ts packages/ui/src/locale/__tests__/messages.test.ts` | 组件测试套件失败：`Failed to resolve import "../upload.vue"`（组件尚未实现）；locale 断言失败：`Cannot read properties of undefined (reading 'remove')`（`zh.upload` / `en.upload` 未定义；2 failed / 4 passed） | 1 | `gate-logs/b04-tdd-red-component.log` |

实现后浏览器验收阶段还复现并修复了以下真实缺陷（保留日志）：

- 首轮定向 a11y：states 示例 disabled 上传根节点使用 `opacity: var(--fit-opacity-disabled)`，导致提示文本、成功链接、大小与状态文案在明暗主题下对比度不足（axe `color-contrast(serious)`，亮色 2.12–2.18:1、暗色 2.85–3.32:1）；改为禁用态触发区使用 `--fit-color-border` / `--fit-color-bg-page` / `--fit-color-text-secondary` 静音配色（不再整体降透明度），列表文本保持正常对比度，a11y 10/10 通过。
- 首轮单测：`readonly` prop 误写为 `readonly.value`（prop 非 ref），导致只读态未锁定触发按钮与操作按钮；改为直接读取 prop 后通过。
- 首轮单测：拖拽态 `is-dragging` 类在事件后同步断言失败（Vapor 渲染更新为异步微任务）；测试补充 `await nextTick()` 后通过。
- 首轮单测：上传中表单提交用例 `form.validate()` 为多段异步校验，原 `flush()` 微任务轮次不足；改为宏任务 + `nextTick` 刷新后通过。
- 首轮 e2e：暗色主题用例原断言 `.fit-upload` 父节点带 `data-fit-theme`，实际 Provider 为祖父节点；改为断言 `.fit-config-provider` 后通过。
- 首轮全量 visual：`playground-light.png` / `playground-dark.png` 因首页新增 3 个 upload 示例链接而变化（1440×4033 → 1440×4129，+96px = 3 × 32px；差异区域行 3404–4032、列 24–227；公共区域差异像素 23,718（亮）/ 23,753（暗）；新图自第 3404 行起整体下移 96px 后与旧图逐像素一致（shiftMismatch=0），新图底部 96 行与旧图底部 96 行逐像素一致（bottomMismatch=0））。

## 三、根因

1. **缺少文件上传组件与 locale 文案**：既有 38 个 UI 组件无上传能力；需要新增 `FitUpload`（文件选择、列表、状态、拖拽、限制、自定义上传、取消/重试/移除、Form 集成）与 `FitUploadLocaleMessages`（zh-CN/en-US）。
2. **上传请求由业务注入**：组件不发起网络请求，`upload(file, signal, onProgress)` 接收文件快照、`AbortSignal` 与进度回调（0-100，越界钳制并取整），返回 `Promise<{ url?: string } | void>`；未提供 `upload` 时文件保持 `ready`，可调用 `submit()` 手动触发；`autoUpload=false` 时选择后保持 `ready` 等待 `submit()`。
3. **取消信号与迟到响应**：每个上传任务以 `Map<id, { controller, seq }>` 跟踪；取消/移除/清空/卸载时 `controller.abort()` 并删除任务；resolve/reject/onProgress 回调按 `controller.signal.aborted`、任务存在性与 `seq` 校验，取消/移除/重试/外部受控更新后的迟到响应一律丢弃；`onUnmounted` 置 `unmounted` 标记并中止全部任务，禁止异步回写。
4. **重复文件、部分失败与限制**：校验顺序为类型（`accept` 支持 `.ext` / `type/*` / `type/subtype` / `*`）→ 大小（`maxSize`）→ 重复（同名同大小，含已有列表与同批）→ 数量（`maxCount`，0 不限制）；被拒绝文件经 `reject` 事件回传 `{ name, size, reason }`；多文件各自独立任务，部分失败互不影响。
5. **上传中的表单提交**：状态切换（开始上传/成功/失败/取消/重试/移除）发出 `change` 并回报 FormItem 校验，进度更新只发 `progress` 与 `update:modelValue`（不触发校验）；业务可在自定义规则中检查 `status === 'uploading'` 拒绝提交，上传完成后 `change` 重新校验自动清除错误（states 示例与单测/e2e 覆盖）；`validateEvent=false` 可关闭校验回报。
6. **Vapor `defineModel` 同步读回旧值陷阱**：`defineModel<FitUploadFile[]>('modelValue', { default: () => [] })` 配合本地 `currentFiles` 与 `watch(value, ..., { flush: 'sync' })` 同步，规避连续操作读回旧值。
7. **Form 集成与上下文继承**：`FORM_ITEM_CONTEXT_KEY` 注入继承 `size`/`disabled`/`status`/`describedBy`；`disabled` 从 Form/FormItem 传导，`readonly` 为组件级 prop（与 B01–B03 一致）；错误状态输出 `is-error` + `aria-invalid` + `aria-describedby` 合并；焦点离开组件触发 `blur` 校验。
8. **无障碍与对比度**：根节点 `role="group"` + `aria-label`；触发按钮为原生 button（可见文案即可访问名称）；隐藏文件输入 `display: none` + `aria-hidden` + `tabindex="-1"`；进度条 `role="progressbar"` + `aria-valuenow`；图标操作按钮带本地化 `aria-label` 与 `title`；禁用态不使用整体 opacity，避免文本对比度不足。
9. **既有生成产物断言同步**：新增组件使 UI 组件组 38 → 39、full 注册 56 → 57、样式组 44 → 45；同步 `vapor-plugin.test.ts`、`consumer/styles.test.ts`、`package/style-deps.test.ts`（no-deps 列表加 `upload`）、`treeshake/style-consumption.test.ts` 计数断言（仅按新组件更新，未削弱既有断言）。
10. **playground 主题基准变化**：首页索引由 `examples.json` 驱动，新增 3 个 upload 示例链接使页面变长 96px；以实际像素 diff 为依据更新 `playground-light.png` / `playground-dark.png` 两个基准（其余既有基准零改动）。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/upload/types.ts`（新增） | `FitUploadStatus`、`FitUploadFile`（契约字段 id/name/size/status/progress/url?/raw?）、`FitUploadProgressHandler`、`FitUploadRequest`、`FitUploadRejectReason`、`FitUploadRejectedFile`、`FitUploadProps`（中文 JSDoc）。 |
| `packages/ui/src/upload/upload.vue`（新增） | Vapor SFC 组件：`defineModel` 文件列表 + 本地 `currentFiles` 同步；props accept/multiple/maxCount/maxSize/drag/upload/autoUpload/disabled/readonly/size/status/tip/name/id/label/required/describedBy/validateEvent；emits change/reject/progress/success/error/cancel/retry/remove；expose submit/cancel/retry/remove/clear/focus；文件选择/拖拽/校验/上传任务表（AbortSignal + seq）/进度/取消/重试/移除/清空/卸载清理；FormItem 上下文与 change/blur 校验；hidden input；本地化无障碍文案。 |
| `packages/ui/src/upload/component.meta.ts`（新增） | `name: 'FitUpload'`、`dir: 'upload'`、`category: 'form'`、`docs: 'components/upload'`、`exports: ['FitUpload']`、`examples: ['basic','features','states']`、`status: 'stable'`。 |
| `packages/ui/src/upload/index.ts`（新增） | 子路径入口：导入 `./style/index.css`，导出组件与全部类型。 |
| `packages/ui/src/upload/style/index.css`（新增） | 仅引用 Design Tokens；sm/md/lg、error/success/warning、disabled/readonly、拖拽区与拖拽高亮、文件条目五态、进度条、操作按钮、焦点环、窄屏布局、`prefers-reduced-motion` 降级；无硬编码色值/阴影/动效。 |
| `packages/ui/src/upload/examples/{basic,features,states}.vue`（新增） | basic（选择/自动上传/进度/移除 + DemoPanel props）；features（拖拽/多选/限制/类型过滤/拒绝提示/取消/重试/移除/手动提交）；states（尺寸/状态/五种文件状态/表单校验含上传中提交/禁用表单）。 |
| `packages/ui/src/upload/__tests__/`（新增） | `upload.test.ts` 52 例 + `upload-expose-host.vue` + `upload-form-host.vue` + `upload-slot-host.vue`：基础渲染/状态/国际化、选择与 v-model、限制/类型过滤/重复文件、自定义上传/进度/失败/部分失败、取消/重试/移除/卸载清理/外部受控更新、拖拽、插槽、Form 集成、样式纪律。 |
| `packages/ui/src/locale/messages.ts`、`locale/index.ts`、`config-provider/types.ts`、`locale/__tests__/messages.test.ts` | 新增 `FitUploadLocaleMessages`（ariaLabel/selectFile/dropText/dropHint/remove/cancel/retry/progressLabel/ready/uploading/success/error/cancelled）与 zh-CN/en-US 文案；导出类型；补 locale 断言。 |
| `packages/ui/src/{full,index,style}.ts`、`packages/ui/package.json`、`packages/ui/src/generated/*` | `pnpm build:ui` 生成产物：子路径 exports、全量注册、根入口导出、样式入口、manifest/docs-nav/examples/whitelist。 |
| `apps/docs/components/upload.md`（新增） | Props/Events/Slots/Exposes 表、DemoFrame basic/features/states、DemoPanel、CSS Variables、无障碍、Vapor 说明、源码链接；`check:api` 39 组件 0 差异。 |
| `tests/e2e/components/b04.spec.ts`（新增，5 用例） | 文件选择/自动上传/成功链接/移除、拖拽/取消/重试/类型与重复拒绝/手动提交、状态类与五种文件状态/表单校验（含上传中提交）、暗色主题配色切换、视口/触控尺寸/移动端无横向溢出；Chromium desktop-1440 + mobile-390。 |
| `tests/visual/components/b04.spec.ts`（新增，2 基准） | `b04-light.png` / `b04-dark.png`（states 示例明暗）。 |
| `tests/accessibility/components/b04.spec.ts`（新增，10 用例） | 3 示例 × 明暗 + 表单错误态 × 明暗 + 拒绝提示态 × 明暗；axe 零 serious/critical。 |
| `tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` | 因首页新增 3 个 upload 示例链接更新（证据见 §2/§7）。 |
| `tests/{consumer/styles,package/style-deps,treeshake/style-consumption,unit/vite-plugin/vapor-plugin}.test.ts` | 同步组件组 38 → 39、full 56 → 57、样式组 44 → 45、no-deps 列表加 `upload` 等生成产物断言。 |
| `gate-logs/b04-*.log`（新增，强制跟踪） | TDD 红证据、各门禁与浏览器验收日志。 |
| `docs/superpowers/reports/B04-report.md`（新增） | 本报告。 |

未修改：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、根配置、公共 tsconfig、`AGENTS.md`、任务卡、`packages/theme/src/state-matrix.ts`、`tests/fixtures/component-gallery/src/app.vue`、其他任务 worktree。

## 五、API 影响

- **新增公开组件**：`FitUpload`（子路径 `@geniusmanyxh/fit-ui/upload` 与根入口导出），类型 `FitUploadStatus`、`FitUploadFile`、`FitUploadProgressHandler`、`FitUploadRequest`、`FitUploadRejectReason`、`FitUploadRejectedFile`、`FitUploadProps`。
- **新增公开 locale 类型**：`FitUploadLocaleMessages`（13 项文案），zh-CN/en-US 内置文案；`FitLocaleMessages` 增加 `upload` 字段（类型层面新增，既有字段不变）。
- **生成产物**：`packages/ui/package.json` 新增 `./upload` 与 `./upload/style.css` 导出；`full.ts` 注册 `FitUpload`；`style.ts` 引入样式；`generated/*` 增加元数据/示例/导航/白名单。
- **无破坏性变更**：既有组件 API、样式、主题令牌与测试断言未削弱；仅按新组件更新计数断言。
- **上传契约说明**：
  - `FitUploadFile` 字段与 ADR-009 §4 完全一致（`id/name/size/status/progress/url?/raw?`）；`v-model` 绑定 `FitUploadFile[]`（默认 `[]`）。
  - 自定义上传方法：`upload?: (file: FitUploadFile, signal: AbortSignal, onProgress: (percent: number) => void) => Promise<{ url?: string } | void>`。在契约示例的 `(file, signal)` 基础上增加第三参数 `onProgress` 用于进度回报（函数参数逆变，2 参数实现可直接赋值，向后兼容）；`onProgress` 越界钳制到 0-100 并取整，非有限值忽略。
  - 校验顺序：类型 → 大小 → 重复（同名同大小）→ 数量；`reject` 事件回传 `{ name, size, reason }`，`reason` 为 `'type' | 'size' | 'count' | 'duplicate'`；全部被拒绝时不发 `change`。
  - 状态机：`ready` →（`submit()`/自动上传）→ `uploading` → `success` / `error` / `cancelled`；`error`/`cancelled` 可 `retry()` 重新进入 `uploading`；任意状态可 `remove()`；`clear()` 中止全部上传并清空。
  - 取消/移除/清空/卸载/外部受控更新移除文件时 abort 对应任务；迟到 resolve/reject/onProgress 按 `signal.aborted` + 任务存在性 + `seq` 丢弃。
  - `autoUpload` 默认 `true`；`autoUpload=false` 或未提供 `upload` 时文件保持 `ready`，`submit()` 仅上传 `ready` 文件。
  - `name` 渲染 hidden input，值为成功文件 URL（无 `url` 取文件名）以逗号连接。
- **Form 集成说明**：Form/FormItem 上下文当前仅提供 `disabled`/`size`/`status`/`describedBy`，无 `readonly` 上下文字段；`readonly` 为组件级 prop，`disabled` 可从 Form/FormItem 传导。列表/状态变化触发 `change` 校验、焦点离开组件触发 `blur` 校验（`validateEvent=false` 可关闭）；上传中提交由业务规则检查 `status === 'uploading'` 拒绝，上传完成后 `change` 重新校验清除错误（states 示例、单测与 e2e 覆盖）。
- **无新依赖**：锁文件与 workspace catalog 零 diff。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/b04` 内执行；`test:package`、`test:treeshake`、`test:consumer` 串行执行；浏览器端口使用任务卡 `FIT_TEST_PORT=5404` / `FIT_GALLERY_TEST_PORT=5414`，结束后确认无监听。日志位于 `gate-logs/b04-*.log`（已随代码提交归档）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/upload/__tests__/upload.test.ts packages/ui/src/locale/__tests__/messages.test.ts`（TDD 红） | 失败：缺 `../upload.vue` + locale `upload` 未定义（2 failed / 4 passed） | 1 | `gate-logs/b04-tdd-red-component.log` |
| `pnpm lint` | 0 warnings / 0 errors（861 文件，96 规则） | 0 | `gate-logs/b04-lint.log` |
| `pnpm format:check` | All matched files use the correct format（1048 文件） | 0 | `gate-logs/b04-format-check.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/b04-typecheck.log` |
| `pnpm test:unit` | 101 文件 / 1593 用例通过（60.78s；upload 52 例 + locale 6 例） | 0 | `gate-logs/b04-test-unit.log` |
| `pnpm test:coverage` | 101 文件 / 1593 用例通过；All files 98.68% / 94.46% / 99.07% / 99.73%；`upload.vue` 97.07 / 92.14 / 100 / 100；公共工具 13/13（100%）PASS | 0 | `gate-logs/b04-coverage.log` |
| `pnpm build` | `build:ui` 39 组件 + `build:ai` 6 组件通过 | 0 | `gate-logs/b04-build.log` |
| `pnpm build:ui` | 生成 39 个组件入口并构建完成 | 0 | `gate-logs/b04-build-ui.log` |
| `pnpm test:package` | 11 文件 / 93 用例通过（105.34s；公开示例 121 个独立构建 + 严格类型检查通过） | 0 | `gate-logs/b04-test-package.log` |
| `pnpm test:treeshake` | 6 文件 / 37 用例通过（157.45s） | 0 | `gate-logs/b04-test-treeshake.log` |
| `pnpm test:consumer` | 串行 4 段共 35 用例通过（types 9 + styles 14 + examples 4 + size-audit 8） | 0 | `gate-logs/b04-test-consumer.log` |
| `pnpm docs:build` | VitePress 构建成功（4.13s） | 0 | `gate-logs/b04-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 39 组件，缺页 0，差异 0 条 | 0 | `gate-logs/b04-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/b04-check-coverage.log` |
| `FIT_TEST_PORT=5404 FIT_GALLERY_TEST_PORT=5414 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=chromium-mobile-390 tests/e2e/components/b04.spec.ts` | 10 passed（5 用例 × 2 视口） | 0 | `gate-logs/b04-e2e-chromium.log` |
| `FIT_TEST_PORT=5404 FIT_GALLERY_TEST_PORT=5414 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/components/b04.spec.ts` | 10 passed（9.7s） | 0 | `gate-logs/b04-a11y-targeted.log` |
| `FIT_TEST_PORT=5404 FIT_GALLERY_TEST_PORT=5414 pnpm test:visual` | 108 passed（1.4m；含 B04 2 个新基准与 2 个 playground 主题基准） | 0 | `gate-logs/b04-test-visual.log` |
| `FIT_TEST_PORT=5404 FIT_GALLERY_TEST_PORT=5414 pnpm test:a11y` | 345 passed（含 B04 10 用例） | 0 | `gate-logs/b04-test-a11y.log` |
| `git diff --check` | 无空白错误 | 0 | — |

补充说明：

- 新增测试无 `.skip` / `.todo` / `.only`；各测试日志无 skipped。
- `pnpm test:package` 与 `pnpm test:treeshake` 未并行；`test:consumer` 串行执行。
- 未运行 `pnpm test:perf`（不在 B04 任务卡门禁清单内，且未修改性能基线）；体积证据见 §8。
- 全量 e2e（12 项目）未运行；按任务卡要求执行定向 Chromium（desktop-1440 + mobile-390）。

## 七、浏览器验证

- **环境**：Playwright 1.66.1，Chromium headless shell（本机已安装 chromium-1260）；端口 5404（playground）/ 5414（gallery），运行后已停止并确认无监听。
- **e2e（10/10 通过）**：
  - 文件选择、自动上传进度、成功链接与移除：点击触发按钮触发 `filechooser` 选择 `report.txt`；条目出现并进入 `is-uploading`，进度条 `role="progressbar"`；等待 `is-success` 与状态文案「上传成功」，链接 `href=https://example.com/files/report.txt`、`target=_blank`；状态文本 `report.txt:success`；点击移除后列表清空、状态回到「空」。
  - 拖拽上传、取消与重试、类型/重复拒绝与手动提交：`dragenter` 后拖拽区 `is-dragging`，`drop` 添加 `drop.png` 并复位；点击「取消上传 drop.png」进入 `is-cancelled`/「已取消」；点击「重试上传 drop.png」重新上传并成功；`setInputFiles` 选择 `bad.txt` 触发拒绝提示「bad.txt（类型不符）」，重复 `drop.png` 触发「drop.png（重复文件）」且列表仍 1 项；手动提交示例选择 `a.pdf`/`b.png` 后状态 `ready,ready`，点击「开始上传」后 `success,success`。
  - 状态类、五种文件状态与表单校验联动：sm/md/lg 尺寸类；disabled 触发按钮禁用且无操作按钮；readonly 无操作按钮；error `aria-invalid="true"`；success/warning 类；静态 5 项文件状态（ready/uploading 45% + `aria-valuenow=45`/success 链接/error/cancelled）；表单必填错误「请上传文件」→ 选择文件上传中提交错误「文件正在上传，请稍候」→ 上传成功错误自动清除 → 再次提交结果 `true`；禁用表单触发按钮禁用。
  - 暗色主题：`.fit-config-provider` `data-fit-theme="dark"`，触发按钮背景色与亮色不同。
  - 视口与移动端：拖拽区不超出视口、高度 ≥120px；操作按钮 ≥24×24px；页面无横向溢出（`scrollWidth - clientWidth ≤ 1`）。
- **视觉（108/108 通过）**：
  - 新增基准：`tests/visual/__snapshots__/visual-chromium/b04-light.png`、`b04-dark.png`（已查看确认明暗配色、尺寸/状态/五种文件状态/表单校验样式正确）。
  - 更新基准：`playground-light.png` / `playground-dark.png`（首页新增 `core/upload/{basic,features,states}` 3 个链接，尺寸 1440×4033 → 1440×4129，+96px = 3 × 32px；与 HEAD 基准逐像素比较：差异区域行 3404–4032、列 24–227，公共区域差异像素 23,718（亮）/ 23,753（暗）；新图自第 3404 行起整体下移 96px 后与旧图逐像素一致（shiftMismatch=0），新图底部 96 行与旧图底部 96 行逐像素一致（bottomMismatch=0）；已查看 diff 图确认仅新增 3 条链接及其下方位移；`gate-logs/b04-visual-theme-baseline-update.log` 记录再生成，明暗差异像素 5,945,760）。
- **无障碍（345/345 通过）**：B04 10 用例（basic/features/states × 明暗、表单错误态 × 明暗、拒绝提示态 × 明暗）axe 零 serious/critical；全量 a11y 345 用例通过。
- **截图**：视觉基准 PNG 即浏览器截图证据，位于 `tests/visual/__snapshots__/visual-chromium/`；e2e 失败 trace 已清理，不提交 `test-results/`。

## 八、性能与体积

- **构建产物**（`pnpm build` 后 `packages/ui/dist/`）：
  - `upload-CDu2cvVy.js`：21,818 B raw / 5,864 B gzip（含组件逻辑与内联图标）。
  - `upload/style.css`：10,858 B raw / 1,937 B gzip。
  - `upload/index.js`：99 B raw / 109 B gzip（仅导出与样式导入）。
  - `dist/style-deps.json`：`upload` 的 `direct: []`（无组件样式依赖），`styles: ['upload']`。
- **Tree Shaking**：`test:treeshake` 6 文件 / 37 用例通过；`test:consumer` 的 `size-audit` 8 用例通过（未修改体积基线）。
- **性能基线**：未修改 `tests/perf/baseline.json`；`pnpm test:perf` 不在 B04 门禁清单内，未执行。
- **构建幂等**：`pnpm build` 后生成产物与提交内容一致，无额外 diff。

## 九、两轮评审发现与修复

### 第一轮：需求符合性

1. **发现**：`readonly` prop 误写为 `readonly.value`（prop 非 ref），只读态未锁定触发按钮与操作按钮，单测失败。
   **修复**：`locked` 与 `rootClass` 改为直接读取 `readonly` prop；只读态触发按钮禁用、操作按钮隐藏、拖拽/选择/上传/取消/重试/移除/清空全部守卫。
2. **发现**：states 示例 disabled 上传根节点使用 `opacity: var(--fit-opacity-disabled)`，导致提示文本、成功链接、大小与状态文案在明暗主题下对比度不足（axe `color-contrast(serious)`，亮色 2.12–2.18:1、暗色 2.85–3.32:1）。
   **修复**：移除根节点整体透明度，禁用态触发区改用 `--fit-color-border` / `--fit-color-bg-page` / `--fit-color-text-secondary` 静音配色（对比度达标），列表文本保持正常；同步移除文档 CSS Variables 中未再使用的 `--fit-opacity-disabled` 行；a11y 10/10 通过。
3. **发现**：`id` prop 初版放在隐藏文件输入上，FormItem `for` 关联无法聚焦到可见控件。
   **修复**：`id` 移至触发按钮（与 FitTimePicker 一致），隐藏文件输入不占 id；单测断言同步。
4. **发现**：`onProgress` 未过滤 `NaN`/非有限值，可能写入非法进度。
   **修复**：增加 `Number.isFinite(percent)` 守卫并补单测。
5. **发现**：外部受控 `modelValue` 更新移除上传中文件时，未中止对应在途请求。
   **修复**：新增 `watch(currentFiles, ..., { flush: 'sync' })` 中止孤儿任务并补单测（signal.aborted + 迟到响应忽略）。
6. **发现**：e2e 暗色主题用例断言 `.fit-upload` 父节点 `data-fit-theme`，实际 Provider 为祖父节点。
   **修复**：改为断言 `.fit-config-provider`；定向 e2e 10/10 通过。
7. **发现**：文档 CSS Variables 表列出未使用的 `--fit-color-on-primary`，Vapor 说明中「重试时 abort 并删除任务」表述不准确。
   **修复**：移除未使用变量行；改为「取消/移除/清空/卸载时 abort 并删除任务，重试时重新创建任务」；`check:api` 39 组件 0 差异。
8. **发现**：e2e 初版遗留未使用 `dropFiles` 辅助函数，lint 报错。
   **修复**：移除未使用函数与 `Page` 类型导入；lint 0/0。

### 第二轮：工程质量

1. **发现**：`runUpload` 初版存在不可达防御分支（`!uploadFn`、`!file`、`previous` 任务），且 `onProgress`/resolve/catch 的 abort 判定顺序导致部分分支无法命中，`upload.vue` 分支覆盖率偏低。
   **修复**：`runUpload(file, uploadFn)` 由调用方传入已校验的文件与上传方法，移除死分支；abort 判定前置；补充取消后进度、卸载后进度、非 error/cancelled 重试、未知 id 操作、clear 中止等单测；`upload.vue` 覆盖率提升至 97.07 / 92.14 / 100 / 100。
2. **发现**：`clear()` 单测初版在独立宿主实例上调用，未真正验证同一实例的在途任务被 abort。
   **修复**：改为同一 ExposeHost 实例选择两个文件后调用 `clear()`，断言两个 `AbortSignal` 均 aborted 且列表清空。
3. **发现**：拖拽态单测同步断言 `is-dragging` 类，未等待 Vapor 异步渲染；上传中表单提交用例 `flush()` 微任务轮次不足。
   **修复**：拖拽断言前补 `await nextTick()`；`flush()` 改为宏任务 + `nextTick` 刷新。
4. **发现**：`tests/treeshake/style-consumption.test.ts`、`tests/consumer/styles.test.ts`、`tests/package/style-deps.test.ts`、`tests/unit/vite-plugin/vapor-plugin.test.ts` 硬编码组件组 38 / full 56 / 样式组 44，新增组件后失败。
   **修复**：按新组件更新为 39 / 57 / 45 并在 no-deps 列表加入 `upload`；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 全部通过。
5. **发现**：全量 visual 中 `playground-light/dark.png` 因首页新增 3 个 upload 示例链接而变化（1440×4033 → 1440×4129，+96px；差异区域行 3404–4032、列 24–227；公共区域差异像素 23,718 / 23,753；下移 96px 后逐像素一致）。
   **修复**：确认实际截图仅新增 3 条示例链接及其下方位移后，以 `--update-snapshots` 更新两个 playground 主题基准并记录日志；全量 visual 108/108 通过；未触碰其他既有基准。
6. **复核**：最终复跑 `pnpm lint`（861 文件 0/0）、`pnpm format:check`（1048 文件）、`pnpm typecheck`、`pnpm test:unit`（101/1593）、`pnpm test:coverage`（101/1593，公共工具 100%）、`pnpm build`（39+6）、`pnpm build:ui`（39）、`pnpm test:package`（11/93）、`pnpm test:treeshake`（6/37）、`pnpm test:consumer`（35）、`pnpm docs:build`（4.13s）、`check:api`（39 组件 0 差异）、`check:coverage`（35/35）、定向 Chromium e2e（10/10）、`pnpm test:visual`（108/108）、`pnpm test:a11y`（345/345），全部退出码 0；`git diff --check` 无空白错误。

## 十、遗留风险

1. **Form readonly 传导**：Form/FormItem 上下文当前没有 `readonly` 字段（既有 Form 仅支持 `disabled`），因此 `readonly` 仅作为 `FitUpload` 组件级 prop 生效；`disabled` 已从 Form/FormItem 传导并有单测/e2e 覆盖。若后续要求 Form 级只读，需要扩展 Form 上下文（超出 B04 范围）。
2. **上传中的表单提交语义**：Form 组件本身无内置「上传中阻止提交」逻辑；FitUpload 在状态切换时发出 `change` 并回报 FormItem 校验，业务可在自定义规则中检查 `status === 'uploading'` 拒绝提交（states 示例、单测与 e2e 覆盖），上传完成后错误自动清除。若需组件级自动阻止，需要扩展 Form 或新增约定。
3. **`upload` 第三参数 `onProgress`**：契约示例为 `(file, signal)`；本实现增加第三参数 `onProgress(percent)` 用于进度回报，2 参数实现可直接赋值（向后兼容），已在类型 JSDoc、文档与报告说明。
4. **`accept` 与 MIME**：`type/*` 与 `type/subtype` 依赖浏览器提供的 `File.type`；`File.type` 为空时仅扩展名 token（`.ext`）可匹配（与原生 accept 行为一致）。
5. **重复文件判定**：按「同名同大小」判定重复（含已有列表与同批文件），不做内容哈希；移除后可重新选择。
6. **全量 e2e 未执行**：按任务卡要求仅执行定向 Chromium（desktop-1440 + mobile-390）；Firefox/WebKit 与 tablet/laptop 视口未跑，Lead 集成阶段可在 `pnpm verify` 中覆盖。
7. **性能基线未跑**：`pnpm test:perf` 不在 B04 门禁清单内，未修改 `tests/perf/baseline.json`；如需性能回归证据由 Lead 在集成环境执行。
8. **覆盖率未覆盖分支**：`upload.vue` 未命中分支主要为 `hasInjectionContext()` 无上下文分支、ConfigProvider 缺省回退、禁用态 `openPicker` 守卫与防御性 `!latest` 分支；组件覆盖率 97.07 / 92.14 / 100 / 100，整体 98.68 / 94.46 / 99.07 / 99.73，远高于阈值，未降低覆盖率或扩大排除范围。
9. **playground 主题基准更新**：`playground-light/dark.png` 因首页示例链接增加而更新；若其他并行任务也新增示例，集成时可能再次需要合并更新该基准（属预期变化，非组件视觉回归）。
10. **视觉基准平台**：2 个 B04 基准在 Windows Chromium 生成；仓库既有基准同为跨平台无后缀命名，若 CI 字体渲染差异导致像素比超阈值，需在 CI 环境复核（`maxDiffPixelRatio=0.002`）。
11. **未推送/未合并**：所有提交仅在本地分支 `fit2/b04-upload`，未 push、未合并、未发布、未打 tag；由 Captain 集成。

## 十一、提交记录

| SHA | 提交 |
| --- | --- |
| `8dbe50e` | `feat(upload): 新增 FitUpload 文件上传组件与 locale 文案`（组件、locale、示例、文档、生成产物、单测、e2e/visual/a11y、视觉基准、断言同步、门禁日志） |
| 本报告提交（分支 tip） | `docs(report): 添加 B04 交付报告` |

## 十二、状态

`READY_FOR_REVIEW`

- 已完成：`FitUpload` 组件与类型、locale 文案、示例、文档、生成产物、单测、e2e/visual/a11y、两轮评审与修复、全部门禁通过。
- 待 Captain 决策/执行：审阅报告与 diff；合并 `fit2/b04-upload` 到集成分支（本任务未合并、未推送、未发布、未打 tag）。
