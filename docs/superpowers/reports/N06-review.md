# N06 Lead 评审记录 — RC.2 集成验收

- 评审人：FitUI Captain（Lead 集成负责人，亲执）
- 日期：2027-01-01
- 验收对象：`fit2/n00-integration`（N01–N05 串行合并后 + 集成期修复）
- 受验代码：E2E/visual/a11y 于 `5dfd615`；单测/覆盖率/构建/消费于 `2af6033`（同代码内容，`5dfd615` 仅含类型修复与 tsconfig 覆盖）；候选产物于 release 提交后

## 门禁结果（12 项全绿，日志 gate-logs/n06-*）

| # | 门禁 | 结果 | 日志 |
| --- | --- | --- | --- |
| 1 | API 冻结 | 差异 0 条（ui 55 组件/179 类型/89 子路径/80 公开值；ai 15/37/35/19） | n06（复用各合并点复跑 + N01–N05 逐任务） |
| 2 | lint / format:check / typecheck | 0 警告 0 错误 / 全过 / 0 错误 | 合并提交钩子输出 |
| 3 | 全量单测 | 158 文件 **2229 例**全过（122s） | n06-unit.log |
| 4 | 覆盖率 | 语句 98.37% / 分支 94.26% / 函数 98.94% / 行 99.57%；公共工具行 100%（≥95% PASS） | n06-coverage.log |
| 5 | 双包构建 + 四应用构建 + 文档构建 | 全部通过（36s，Rolldown） | n06-build-packages.log / n06-build-apps.log / n06-docs-build.log |
| 6 | test:package | 12 文件 107 例全过 | n06-test-package.log |
| 7 | test:treeshake | 6 文件 37 例全过 | n06-treeshake.log |
| 8 | test:consumer | 11 文件 38 例全过（修复后复跑） | n06-consumer-rerun.log |
| 9 | 明暗视觉（visual-chromium） | 169 例全过，基准零改动 | n06-visual.log |
| 10 | 无障碍（a11y-chromium） | **521 例 0 失败**（RC.1 的 2 项环境失败经 N05 归零） | n06-a11y.log |
| 11 | 完整 E2E 三引擎 × 四视口 | **12 项目 × 399 = 4788 例 0 失败**（chromium 段 1596 全过；firefox+webkit 段 3120 全过，2.5h） | n06-e2e.log + n06-e2e-fw.log |
| 12 | Changesets RC.2 | fit-ui `2.0.0-rc.2`；fit-ai 无源码变更保持 `1.0.0-rc.1`（差异记录见下） | release 提交 + pre/rc-2-release.md |

## 集成期缺陷（N06 发现并修复，Lead 亲执）

1. `test:consumer` 严格类型检查失败：N03 新增 `responsive-layout.ts` 引用未声明类型 `MediaQueryListener`（该名非标准 DOM 类型，仅存在于注释引用）。修复：补声明 `type MediaQueryListener` 并统一 `MediaQueryLike` 签名（`670c8c0`）。根因是**根 tsconfig 未覆盖 `apps/ai-workspace-example` 与 `apps/migration-example`**，根 typecheck 从未检查这两个应用。
2. 结构性修复：根 tsconfig include 补齐两个应用（`5dfd615`），应用 `__tests__` 目录按应用自身 tsconfig 策略排除（应用测试文件存在 6 处历史类型债：isWellFormed 需 ES2024 lib ×2、私有成员访问 ×3、缺导入 ×1，从未被任何 typecheck 覆盖）。**遗留记账**：应用测试文件类型债列入后续批次处理；修复后根 typecheck 全绿。

## Changesets 与版本说明

- 固定流程：聚合 changeset（`.changeset/pre/rc-2-release.md`）→ `pnpm exec changeset version`（pre 模式 tag=rc 保持）→ 版本提交。
- 结果：`@geniusmanyxh/fit-ui` 2.0.0-rc.1 → **2.0.0-rc.2**；`@geniusmanyxh/fit-ai` **无源码变更保持 1.0.0-rc.1**。
- 与方案目标（rc.2 / rc.2 双包）差异的证据与结论：M1 五项任务均未修改 `packages/ai` 源码，changesets 按「仅变更包推进」纪律不为无变更包伪造版本；AI 包与方案目标的 rc.2 对齐推迟至有真实变更或 M8 最终冻结时处理。符合方案「若结果与目标不一致，保留证据并由 Lead 调查，禁止伪造版本」。

## RC.2 本地候选产物

| 包 | 版本 | 大小 | SHA256 |
| --- | --- | --- | --- |
| @geniusmanyxh/fit-ui | 2.0.0-rc.2 | 240 KB | `46a421ebfae47ca9ea320b295f1c6284f0a0b658f3508c4bac348648864677e4` |
| @geniusmanyxh/fit-ai | 1.0.0-rc.1 | 68 KB | `b17e3cbc3dc7f7164aac4d0d79f66693fbb88fc2c197980ff7b416c07168348b` |

产物位置：`gate-logs/n06-rc2-dist/`（未入库，本地候选）；哈希清单 `gate-logs/n06-rc2-sha256.txt`；候选基线提交见 `m1-rc2-acceptance.md`。

## 结论

**N06 验收通过（ACCEPTED）**。M1（RC.2 质量提升）收官：方案 1.2 基准中「无障碍 0 失败」已达成，其余目标保持或超过基线；公开 API 全程零差异；候选版本已按固定流程形成。交付停留在本地集成分支，无推送、无 tag、无发布。
