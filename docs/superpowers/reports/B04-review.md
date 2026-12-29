# B04 评审报告 — FitUpload 上传

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-28
- 被评审分支：`fit2/b04-upload`（tip `07a219b`，代码 `8dbe50e`，基准 `1333298`）
- 合并提交：见 `git log`（`--no-ff` 合并入 `fit2/b00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/b04` 复跑 15 项检查全部通过，含 visual 108、a11y 345、定向 Chromium e2e 10）

## 一、需求符合性评审

| 任务卡 B04 / ADR-009 §4、§5 / 方案 §5.3 要求 | 判定 | 证据 |
|---|---|---|
| `FitUploadStatus = 'ready' \| 'uploading' \| 'success' \| 'error' \| 'cancelled'` 与 `FitUploadFile { id, name, size, status, progress, url?, raw? }` | ✅ | `packages/ui/src/upload/types.ts` 与契约字段一致；`upload.test.ts` 52 例覆盖五态与字段 |
| 文件选择、列表展示、操作状态和无障碍交互；上传请求由业务注入 | ✅ | `upload(file, signal, onProgress)` 自定义上传方法；未提供时保持 `ready` 可 `submit()`；`role="group"`/`progressbar`/本地化 `aria-label` |
| 文件数量和大小限制、类型过滤、拖拽、多选、自定义上传、取消、重试、移除 | ✅ | 校验顺序 类型→大小→重复→数量；`reject` 事件回传原因；拖拽/多选/取消/重试/移除/清空；单测 + e2e 通过 |
| `AbortSignal` 传递取消信号；卸载后禁止异步回写 | ✅ | 任务表 `Map<id,{controller,seq}>`，取消/移除/清空/卸载/外部受控移除均 `abort()`；`unmounted` 标记 + `signal.aborted` + `seq` 校验丢弃迟到响应；单测覆盖 |
| 覆盖重复文件、部分失败、取消后迟到响应和上传中的表单提交 | ✅ | 同名同大小重复判定（含已有列表与同批）；多文件独立任务部分失败互不影响；取消后迟到响应丢弃；上传中提交由自定义规则检查 `status === 'uploading'` 拒绝（states 示例/单测/e2e） |
| 表单集成：`disabled`/`readonly`/`size`/`status` 与 Form 校验（必填/自定义） | ✅ | `FORM_ITEM_CONTEXT_KEY` 注入、`reportValidate('change'/'blur')`、`disabled` 传导、`readonly` 组件级；单测 + e2e 必填与上传中提交通过 |
| 明暗主题、品牌色、reduced-motion、仅 Design Tokens | ✅ | `style/index.css` 零硬编码色值（Lead grep 复核）；`prefers-reduced-motion` 降级；a11y 明暗 10 用例通过 |
| 不新增依赖 | ✅ | `pnpm-lock.yaml`/`pnpm-workspace.yaml` 零 diff |
| 新组件统一交付（meta/生成产物/文档/示例/测试/消费） | ✅ | `component.meta.ts`（form/upload/stable）；`pnpm build:ui` 生成产物；`apps/docs/components/upload.md` `check:api` 39 组件 0 差异；3 示例；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 |

## 二、工程质量评审

- 改动范围：57 文件，全部在任务卡 allowed paths 内（`packages/ui/src/upload/`、locale、生成产物、`apps/docs/components/upload.md`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/b04-tdd-red-*.log`（exit 1）→ 实现后绿。
- 视觉基准：新增 2 张 `b04-{light,dark}.png`；更新 2 张既有 `playground-{light,dark}.png`（首页新增 3 个 upload 示例链接，高度 4033 → 4129，+96px；下移 96px 后逐像素一致）。Lead 复核渲染图（`renders/FITU-16/`）：尺寸/状态/五种文件状态/表单校验明暗配色正确；playground 更新为列表新增链接的预期变化，接受。
- 公共 API：新增 `FitUpload`（子路径 `@geniusmanyxh/fit-ui/upload` + 根入口）、`FitUploadStatus`/`FitUploadFile`/`FitUploadProgressHandler`/`FitUploadRequest`/`FitUploadRejectReason`/`FitUploadRejectedFile`/`FitUploadProps`、`FitUploadLocaleMessages`；无破坏性变更。
- 两轮自评审发现并修复：`readonly` prop 误写为 `.value`、禁用态整体 opacity 导致对比度不足（改为静音配色）、`id` 移至触发按钮、`onProgress` 非有限值守卫、外部受控移除中止在途请求、e2e 暗色主题断言目标、文档变量/表述修正、`runUpload` 死分支清理与覆盖率提升（97.07/92.14/100/100）、生成产物计数断言同步（组件组 38→39、full 56→57、样式组 44→45、示例 118→121）、playground 基准更新。
- 遗留说明（接受，不阻塞）：
  1. Form/FormItem 上下文当前无 `readonly` 字段，`readonly` 为组件级 prop；`disabled` 已从 Form/FormItem 传导（与 B01–B03 一致）。
  2. 上传中表单提交语义：Form 无内置阻止逻辑，业务自定义规则检查 `status === 'uploading'` 拒绝提交，上传完成后 `change` 重新校验清除错误（states 示例/单测/e2e 覆盖）。
  3. `upload` 第三参数 `onProgress(percent)` 在契约示例 `(file, signal)` 上向后兼容扩展（2 参数实现可直接赋值）。
  4. `accept` 的 `type/*` 与 `type/subtype` 依赖 `File.type`，为空时仅 `.ext` 可匹配；重复文件按同名同大小判定，不做内容哈希。
  5. 本机仅 Chromium；Firefox/WebKit 与 tablet/laptop 视口未运行（全量跨浏览器矩阵由 CI 夜间/发布候选 workflow 覆盖）。
  6. `pnpm test:perf` 不在 B04 门禁清单，未改性能基线；`upload` 产物 21,818 B raw / 5,864 B gzip，样式 10,858 B raw / 1,937 B gzip。
  7. `upload.vue` 未命中分支主要为 `hasInjectionContext()` 无上下文、ConfigProvider 缺省回退、禁用态 `openPicker` 守卫与防御性 `!latest`；组件覆盖率 97.07/92.14/100/100，整体 98.68/94.46/99.07/99.73，远高于阈值，未降低覆盖率或扩大排除范围。

## 三、Lead 复跑验证（.worktrees/b04，合并前）

日志：`gate-logs/b04-lead-verify.log`（2026-12-28 08:20–08:33 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（101 文件 / 1593 用例） |
| `pnpm test:coverage` | PASS（101 文件 / 1593 用例；Statements 98.68% / Branches 94.46% / Functions 99.07% / Lines 99.73%；公共工具 13/13 100%） |
| `pnpm build` | PASS（39 UI + 6 AI） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（39 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| 定向 e2e（`tests/e2e/components/b04.spec.ts`，chromium-desktop-1440 + mobile-390） | PASS（10 passed，22.2s） |
| `pnpm test:visual` | PASS（108 passed，1.3m） |
| `pnpm test:a11y` | PASS（345 passed，3.6m） |

## 四、结论

ACCEPTED。B04 状态 ACCEPTED。下一任务 B05（FitSpace）从 `fit2/b00-integration` 最新 tip 创建 worktree `.worktrees/b05` 派发。
