# ADR-004 — 阶段 3 启动契约（画廊分片 / 生成产物 / 端口 / 协同纪律）

- 状态：Accepted（Lead，阶段 2 收尾时发布）
- 前置：ADR-001（工具链版本）、ADR-002（阶段 1 契约）、ADR-003（阶段 2 公共件纪律）
- 适用：C02–C11、D03、Q01 及后续所有组件/文档任务

## 1. C01 设计参考冻结

C01（Button/Icon/Divider）经两轮独立评审 ACCEPTED + minor 修复 Lead 复跑全过，
自本 ADR 起冻结为后续组件的**唯一设计参考**：

- 目录模板、`component.meta.ts` 契约、样式组织（`.fit-` 前缀 + `--fit-` 变量 +
  明暗两套语义）、examples 与 `__tests__` 写法，以 `packages/ui/src/{button,icon,divider}/`
  现状为准。
- 视觉数值以 `reports/C01-report.md` 设计参考章节为准（已更正：hover 85% /
  **active 70%**；neutral solid 反转配色向 `--fit-color-bg-surface` 收敛，
  其余语义色向 `--fit-color-text-primary` 收敛）。**禁止自创视觉规范。**
- 控件高度 28/36/44（默认 36）、深海青 `#0F766E` 等全局规范见 `specs/design-system.md`。

## 2. 画廊分片契约（共享 app.vue 冲突隔离）

组件画廊 fixture（`v2/tests/fixtures/component-gallery/`）自阶段 3 起分片：

- 每个任务只改自己的 `src/sections/<task>.vue`（如 `sections/c02.vue`），
  内容为该任务组件的展示矩阵（变体 × 尺寸 × 状态 × 明暗由外层主题驱动）。
  section 组件自带 `<script setup lang="ts" vapor>` 与局部状态，**不含**外层主题逻辑。
- `src/app.vue` 为 **Lead 专属接线层**：持有主题状态（URL `?theme=` 初始化，
  ADR-003 第 2/4 节）、页头、`<main class="fit-gallery" :data-fit-theme>` 外壳与
  共享布局样式（`.fit-gallery__*`）；按任务顺序 import 并渲染各 section。
  **子代理禁改 app.vue**；需要新增 section 时在交付报告注明，Lead 合并后接线。
- C01 既有展示内容由 Lead 提取为 `sections/c01.vue`（像素级等价，视觉基准不重生成）。
- 图标消费沿用 C01 策略：pnpm 严格隔离，经相对路径按需导入单图标模块
  （`../../../../packages/icons/src/icons/<name>`），禁全量导入。
- 视觉基准：各任务新增自己的 `visual/components` 用例与基准；**禁触碰他人基准**；
  画廊整页基准（gallery-light/dark.png）由 Lead 在每次合并接线后统一维护。
- **playground 主题基准（playground-light/dark.png）同由 Lead 合并后维护**：
  playground 首页演示索引经 `demos.ts` glob 扫描 ui/ai examples，组件任务新增示例
  即改变首页内容（阶段 2 收尾实证：C01 合并后索引 2→9 条，旧基准 6669px 差异，
  diff 仅列表区域）。子代理禁重生成该基准；Lead 重生成前须取 diff 图确认差异
  仅为合法内容增长，且明暗差异像素 > 0 用例仍过。

## 3. 生成产物纪律（沿用 ADR-003 第 7 节，细化）

- `packages/ui/src/{index,full,style,theme}.ts`、`generated/`、`resolver/`、`vite/`、
  `style/` 聚合入口与 `packages/ui/package.json` exports 均为 internal/build 管线
  同步产物：任务分支内**只经生成器再生成**（`pnpm build:ui`），禁手写。
- 各任务只提交自己分支的再生成结果；多分支对同一产物的冲突由 **Lead 合并后统一
  重生成**消解（合并 → `build:ui`/`build:ai` → 工作区必须干净 → 门禁）。
- `packages/ai/src/full.ts` 与 `generated/whitelist.ts` 的格式基线偏差已在
  integration a415a95 修复；任务分支若仍报这两文件属基线既有，不计问题、禁修改。

## 4. 端口与浏览器测试环境

- playwright 端口经 env 注入（`internal/testing/src/playwright/config.ts`）：
  `FIT_TEST_PORT`（默认 5303）、`FIT_GALLERY_TEST_PORT`（默认 5310）。
  **浏览器测试必须显式传入本任务分配端口**，否则落回默认端口造成跨 worktree 冲突。
- 阶段 3A 分配：C02 = dev 5107 / test 5317 / gallery 5327；
  C03 = 5108 / 5318 / 5328；C04 = 5109 / 5319 / 5329。
  3B（C05/C06/C08）与阶段 4+ 端口由 Lead 派发时分配。
- 浏览器测试（e2e/a11y/visual）必须沙箱外执行（`dangerouslyDisableSandbox: true`）；
  同一 worktree 内串行，禁并发；跨 worktree 端口隔离方可并行。
- 跑浏览器门禁前先确认分配端口无 LISTENING（Windows 进程树清理可能残留孤儿
  dev server）；发现占用先查明来源，禁杀其他 worktree 进程。

## 5. 协同与派发纪律（阶段 2 实证教训）

- 最多 3 个并行开发代理，各独立分支/worktree（`.worktrees/<task>`）；
  仅 Lead 改公共配置/锁文件、串行 `--no-ff` 合并 fit2/integration。
- **开发/修复/评审优先前台派发**；后台代理曾虚报中间 SHA、同 worktree 多实例
  并发覆盖。Lead 对任何代理声明一律以磁盘证据核验（git log/cat-file/diff + 复跑门禁），
  派发前确认无同 worktree 活跃实例。
- 评审须派全新独立代理（两轮：需求符合性 + 工程质量），不得 resume 开发代理做评审；
  minor 修复可 resume 原开发代理，修复后 Lead 复跑验证再合并。
- `test:package` 在 Windows 偶发失败（疑并发资源争用）：单独复跑一次确认，
  连续失败才立案。

## 6. 图标公开消费路径（C01 minor-3 遗留决策）

现状契约（计划 6.5、ADR-003 第 7 节）未定义公开图标数据消费路径：
`@fit-internal/icons` private 未发布，ui 包 exports 无 `./icons` 子路径。
**决策：阶段 3–5 维持现状**——消费者自备 `FitIconData` 经 `icon` prop 或
`registerIcons` 注册；文档如实说明。是否发布公开图标数据集（独立公开包或
ui 包 `./icons` 子路径）留待阶段 6 R01 迁移指南任务结合旧版消费方式评估，
不在组件任务中自创 API。

**Lead 裁决补记（阶段 6，依据 R01-report §5.3）**：2.0.0 维持自备
`FitIconData`（`:icon` 对象 / `registerIcons` 注册），**不发布公开图标数据集**
（不新增 `@geniusmanyxh/fit-icons` 公开包，也不新增 ui `./icons` 子路径）。
理由：不新增公开 API 面与版本线承诺、天然按需摇树、规避第三方图标集
（Mono/BoxIcons/Material）再分发许可与署名维护、不阻塞 2.0 候选。
是否发布公开数据集留 post-2.0 minor 版本决策；迁移指南「图标消费方式」
已按自备口径如实落盘。

## 7. docs 单测接线（D01 遗留）

D01 的 `apps/docs/vitest.config.ts`（demo-bridge 单测）为本地配置。
Lead 在阶段 2 集成验收后将其并入根 vitest projects，使 `test:unit` 统一覆盖；
子代理禁改根 vitest 配置。
