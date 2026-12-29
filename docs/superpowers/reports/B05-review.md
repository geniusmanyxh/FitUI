# B05 评审报告 — FitSpace 间距

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-28
- 被评审分支：`fit2/b05-space`（tip `29f3060`，代码 `428beaf`，基准 `ed9df36`）
- 合并提交：见 `git log`（`--no-ff` 合并入 `fit2/b00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/b05` 复跑 15 项检查全部通过，含 visual 110、a11y 353、定向 Chromium e2e 10）

## 一、需求符合性评审

| 任务卡 B05 / ADR-009 §5 / 方案 §5.1 要求 | 判定 | 证据 |
|---|---|---|
| 方向（水平/垂直） | ✅ | `direction` 默认 `horizontal`，`fit-space--horizontal/vertical`；单测 + e2e 通过 |
| 间距大小（预设与数值） | ✅ | `size` 预设 sm/md/lg（8/12/16px）或数值 px（负数钳制 0，非有限/非法回退 md）；单测 + e2e 通过 |
| 换行（`wrap`） | ✅ | `is-wrap` → `flex-wrap: wrap`；单测 + e2e 响应式换行通过 |
| 对齐（`align`/`justify`） | ✅ | align 5 值（缺省水平 center / 垂直 stretch）、justify 6 值（默认 start）；单测 + e2e 全量值通过 |
| 插槽内容与分隔符（`split`） | ✅ | 默认插槽（文本/元素/组件/v-for/条件渲染）+ `split` 属性或插槽（插槽优先，`aria-hidden="true"`）；单测 + e2e 通过 |
| 仅 Design Tokens、明暗主题、reduced-motion | ✅ | `style/index.css` 零硬编码色值（Lead grep 复核）；`prefers-reduced-motion` 降级；a11y 明暗 8 用例通过 |
| 无弹层、纯布局组件，Vapor 插槽渲染 | ✅ | `space.vue` 内部 `BlockRenderer`（`defineVaporComponent`）+ `defineSlots` 声明 `default`/`split` 返回 `Block`；无 VNode/h()/getCurrentInstance；`space.vue` 覆盖率 100/100/100/100 |
| 不新增依赖 | ✅ | `pnpm-lock.yaml`/`pnpm-workspace.yaml` 零 diff |
| 新组件统一交付（meta/生成产物/文档/示例/测试/消费） | ✅ | `component.meta.ts`（basic/space/stable）；`pnpm build:ui` 生成产物；`apps/docs/components/space.md` `check:api` 40 组件 0 差异；3 示例；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 |

## 二、工程质量评审

- 改动范围：55 文件，全部在任务卡 allowed paths 内（`packages/ui/src/space/`、生成产物、`apps/docs/components/space.md`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/b05-tdd-red-component.log`（`Failed to resolve import "../space.vue"`，exit 1）→ 实现后绿。
- 视觉基准：新增 2 张 `b05-{light,dark}.png`；更新 2 张既有 `playground-{light,dark}.png`（首页新增 3 个 space 示例链接，高度 4129 → 4225，+96px；下移 96px 后逐像素一致）。Lead 复核渲染图（`renders/FITU-17/`）：嵌套/响应式换行/条件渲染与分隔符/边界场景明暗配色正确；playground 更新为列表新增链接的预期变化，接受。
- 公共 API：新增 `FitSpace`（子路径 `@geniusmanyxh/fit-ui/space` + 根入口）、`FitSpaceDirection`/`FitSpaceAlign`/`FitSpaceJustify`/`FitSpaceSize`/`FitSpaceProps`；无 emits/expose；无破坏性变更。
- 两轮自评审发现并修复：`fill` 与 Vapor 类型推断冲突改名 `block`、`useSlots()` Vapor Block 类型与 `BlockRenderer`、`size` 默认值显式声明、Chromium 计算样式 `flow-start/flow-end` 断言、`blocks` 改为 setup 单次调用避免重复渲染、`defineSlots` 补 `default` 插槽声明、运行时非法值回退单测、生成产物计数断言同步（组件组 39→40、full 57→58、样式组 45→46、示例 121→124）、playground 基准更新。
- 遗留说明（接受，不阻塞）：
  1. `split` 仅渲染在顶层插槽块之间；`v-for` 子项由 `gap` 提供间距，不在 `v-for` 内部插入分隔符（文档已说明）。
  2. `split` 插槽存在但渲染为空时仍保留空分隔符容器（边缘情况）。
  3. 条件渲染空项隐藏依赖现代浏览器 `:empty`/`:has()`；子项容器 `display: contents`，消费者样式应使用 `.fit-space__item > *`。
  4. 分隔符容器固定 `aria-hidden="true"`，仅用于装饰性分隔符。
  5. 本机仅 Chromium；Firefox/WebKit 与 tablet/laptop 视口未运行（全量跨浏览器矩阵由 CI 夜间/发布候选 workflow 覆盖）。
  6. `pnpm test:perf` 不在 B05 门禁清单，未改性能基线；`space` 产物 3,438 B raw / 1,230 B gzip，样式 2,390 B raw / 889 B gzip。

## 三、Lead 复跑验证（.worktrees/b05，合并前）

日志：`gate-logs/b05-lead-verify.log`（2026-12-28 10:54–11:08 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（102 文件 / 1616 用例） |
| `pnpm test:coverage` | PASS（102 文件 / 1616 用例；Statements 98.69% / Branches 94.52% / Functions 99.08% / Lines 99.73%；公共工具 13/13 100%） |
| `pnpm build` | PASS（40 UI + 6 AI） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（40 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| 定向 e2e（`tests/e2e/components/b05.spec.ts`，chromium-desktop-1440 + mobile-390） | PASS（10 passed，15.2s） |
| `pnpm test:visual` | PASS（110 passed，1.3m） |
| `pnpm test:a11y` | PASS（353 passed，3.6m） |

## 四、结论

ACCEPTED。B05 状态 ACCEPTED。下一任务 B06（FitGrid / FitGridItem）从 `fit2/b00-integration` 最新 tip 创建 worktree `.worktrees/b06` 派发。
