# ADR-009 — Beta.1 基础组件能力补齐契约（B01–B10）

- 状态：Accepted（Lead，2026-12-28，Beta.1 启动）
- 前置：ADR-001～008；Alpha.3 阶段验收 `docs/superpowers/reports/alpha3-acceptance.md`（tip `659af09`）
- 适用：B01–B10（Beta.1）；方案 `docs/superpowers/plans/fitui-2.0-upgrade-plan.md` 第五章

## 1. 任务与端口分配

| 任务 | 组件 | 能力 | 优先级 | 分支 | Worktree | dev | test | gallery_test | docs preview |
|---|---|---|---|---|---|---|---|---|---|
| B01 | FitDatePicker | 单日期、禁用日期、快捷选择、清空 | P1 | fit2/b01-date-picker | .worktrees/b01 | 5139 | 5401 | 5411 | 5379 |
| B02 | FitDateRangePicker | 日期区间、双面板、快捷范围 | P1 | fit2/b02-date-range-picker | .worktrees/b02 | 5140 | 5402 | 5412 | 5380 |
| B03 | FitTimePicker | 时分秒、步长、时间限制 | P1 | fit2/b03-time-picker | .worktrees/b03 | 5141 | 5403 | 5413 | 5381 |
| B04 | FitUpload | 文件列表、拖拽、进度、取消、重试 | P1 | fit2/b04-upload | .worktrees/b04 | 5142 | 5404 | 5414 | 5382 |
| B05 | FitSpace | 水平垂直间距、换行、对齐 | P1 | fit2/b05-space | .worktrees/b05 | 5143 | 5405 | 5415 | 5383 |
| B06 | FitGrid / FitGridItem | 响应式布局、跨列、间距 | P1 | fit2/b06-grid | .worktrees/b06 | 5144 | 5406 | 5416 | 5384 |
| B07 | FitTree | 展开、选择、复选、懒加载 | P2 | fit2/b07-tree | .worktrees/b07 | 待分配 | | | |
| B08 | FitTreeSelect | 树形选择、搜索、多选 | P2 | fit2/b08-tree-select | .worktrees/b08 | 待分配 | | | |
| B09 | FitCascader | 多级联动、异步加载 | P2 | fit2/b09-cascader | .worktrees/b09 | 待分配 | | | |
| B10 | FitLayout | Header、Aside、Main、Footer | P2 | fit2/b10-layout | .worktrees/b10 | 待分配 | | | |

- 集成分支 `fit2/b00-integration`（从 Alpha.3 验收 tip `659af09` 创建），worktree `.worktrees/integration`。
- 执行顺序：B01 → B02 → B03 → B04 → B05 → B06 串行（设备 worker 单线程；B01–B03 共享日期/时间工具与弹层模式，串行避免冲突）。B07–B10（P2）在 Beta.2 C15 订单管理参考应用需求验证后进入独立批次（当前 BACKLOG，任务卡已建）。
- 每任务从已验收的 `fit2/b00-integration` tip 创建独立分支/worktree；Lead 串行 `--no-ff` 合并。

## 2. 冻结约束（沿用 ADR-001/007/008）

- 冻结工具链不升级；不新增依赖（日期组件首版不绑定第三方日期库；确需时按申请流程由 Lead 处理）。
- Vapor 强制规范、TDD、两轮评审、报告 12 节、`READY_FOR_REVIEW`/`BLOCKED` 沿用。
- 禁止：删除/跳过测试、降低覆盖率（阈值 95/95/97/90 + 公共工具 95%）、扩大覆盖率排除范围、无依据更新视觉/性能基准、推送远程、npm 发布、正式 tag、部署。
- 交付停留本地 `fit2/b00-integration`；不合并至 `dev-vite8`（除非负责人指示）。

## 3. 日期与时间组件契约（方案 §5.2）

```ts
type FitDateValue = string | null
type FitDateRangeValue = [string, string] | null
type FitTimeValue = string | null
```

- 日期默认 `YYYY-MM-DD`；时间默认 `HH:mm:ss`；本地日历值约定，**禁止日期字符串经过 UTC 转换产生日期偏移**（解析/格式化/比较均用本地日期分量或纯字符串运算）。
- 支持 `v-model`、`v-model:open`、`disabled`、`readonly`、`clearable`、`size`、`status`。
- 日期范围结束时间不得早于开始时间（选择/输入/快捷范围均须保证；非法输入拒绝或纠正并保持受控值一致）。
- 覆盖闰年、月末、跨年、键盘操作、禁用日期和 Form 校验。
- 首版不绑定第三方日期库；日期计算工具放 `packages/ui/src/date/`（纯函数 + 单测，由 B01 建立、B02/B03 复用；不得修改已发布公共 API 语义）。
- 弹层使用现有 overlay 体系（`useEscapeStack`/`useFocusTrap`/`useOutsideClose`/`teleportProps`），支持明暗主题、品牌色与 reduced-motion。

## 4. FitUpload 契约（方案 §5.3）

```ts
type FitUploadStatus = 'ready' | 'uploading' | 'success' | 'error' | 'cancelled'

interface FitUploadFile {
  id: string
  name: string
  size: number
  status: FitUploadStatus
  progress: number
  url?: string
  raw?: File
}
```

- 负责文件选择、列表展示、操作状态和无障碍交互；实际上传请求由业务注入（自定义上传方法）。
- 支持文件数量和大小限制、类型过滤、拖拽、多选、自定义上传方法、取消、重试和移除。
- 使用 `AbortSignal` 传递取消信号；卸载后禁止异步回写；覆盖重复文件、部分失败、取消后迟到响应和上传中的表单提交。
- 表单集成：支持 `disabled`/`readonly`/`size`/`status` 与 Form 校验（必填/自定义校验）。

## 5. 新组件统一交付要求（方案 §5.4）

所有新组件必须包含：

- 组件源码、类型、元数据和独立入口：`packages/ui/src/<dir>/{<name>.vue,types.ts,component.meta.ts,index.ts,style/index.css,examples/*.vue,__tests__/}`；运行 `pnpm build:ui` 更新生成产物（`generated/*`、`full.ts`、`index.ts`、`resolver` 等）。
- Tokens 和主题样式（只引用 Design Tokens，禁止硬编码颜色；明暗主题、状态齐全、reduced-motion）。
- API 中文 JSDoc。
- 基础、进阶及异常状态示例（`examples/basic.vue`、`examples/features.vue`、`examples/states.vue` 或等价）。
- Props、Events、Slots、Expose 和双向绑定测试。
- 键盘交互与无障碍验证（axe 零 serious/critical）。
- 明暗主题及移动端视觉验证（Chromium；视觉基准新增）。
- 真实 tarball 子路径消费（`test:package`/`test:consumer` 自动覆盖新组件；`public-surface.test.ts` 断言所有组件 CSS 使用设计令牌、有公开示例）。
- 自动导入、Tree Shaking、文档导航及可复制示例验证（生成器 + `docs-nav.json`；`apps/docs/components/<dir>.md` 文档页须含 Props/Events/Slots/Exposes 表以通过 `check:api`）。
- 既有生成产物断言同步：`tests/unit/vite-plugin/vapor-plugin.test.ts`（full.ts 注册数量/白名单）、`tests/package/public-surface.test.ts`（组件数/示例数）等按新组件更新（允许修改测试断言以匹配新增组件，不得削弱既有断言）。
- 文档覆盖率：`check:coverage` 的迁移清单为 35 目录（既有组件），新组件不改变该清单；`check:api` 遍历 manifest，新组件必须有文档页且 0 差异。

## 6. 阶段验收

- 每任务 TDD 红→绿、两轮评审、报告 `docs/superpowers/reports/B0X-report.md`。
- 阶段集成后运行 `pnpm test:coverage`、`pnpm verify`（非浏览器步骤 + Chromium 全量 e2e/visual/a11y）、`pnpm test:perf`（环境限制如实记录）。
- 阶段总结报告 `docs/superpowers/reports/beta1-acceptance.md`。
