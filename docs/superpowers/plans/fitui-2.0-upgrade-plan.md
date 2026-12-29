# FitUI 2.0 组件库全面优化升级与后续开发计划

**交接对象：DeepSeek**  
**执行角色：本地 Lead，分阶段串行开发、评审与集成**  
**项目目录：`F:\CodeSpace\FitUI`**  
**基准分支：`dev-vite8`**  
**方案基准提交：`625a4a4`**

> 归档说明（Lead，2026-12-27）：本文件为负责人交付的 Alpha.2 及后续路线图方案原文归档；
> 执行状态以 `docs/superpowers/PROGRESS.md`、`docs/superpowers/HANDOFF.md` 与任务卡为准。

---

## 一、项目现状与升级目标

### 1.1 项目定位

建议将 FitUI 的长期发展方向确定为：

> 基于 Vue Vapor 的高性能、强类型、可定制组件库，重点服务于企业级管理系统和 AI 应用开发。

后续开发围绕五个核心目标。

- **易用性**：开发者按照官方网站示例即可完成安装和使用。
- **稳定性**：发布产物、类型声明、交互行为经过真实消费项目验证。
- **完整性**：具备独立开发中后台管理系统所需的核心组件。
- **差异化**：发挥 Vapor、高性能表格、AI 对话组件和主题系统的优势。
- **可维护性**：建立持续集成、自动化验收、性能基准和版本演进机制。

### 1.2 当前技术基线

以下数据来自上一轮实际评估及本次仓库检查。

| 检查项目 | 当前结果 | 评价 |
|---|---:|---|
| Core 组件组 | 35 | 基础体系已建立 |
| AI 组件组 | 6 | 已具备基本会话能力 |
| 组件示例 | 105 | 数量充足，存在复制使用问题 |
| 单元测试 | 995/995 | 已通过 |
| Statements 覆盖率 | 93.01% | 达标 |
| Lines 覆盖率 | 93.41% | 达标 |
| Functions 覆盖率 | 96.64% | 达标 |
| Branches 覆盖率 | 85.66% | 接近最低要求 |
| 公共协议工具行覆盖率 | 76.92% | 未达到 95% 目标 |
| 公开包声明检查 | 27 个 TS2307 | 需要优先修复 |
| 示例原样复制独立构建 | 0/105 | 需要优先修复 |
| 根入口配合 theme 自动获得组件样式 | 0/41 | 文档与构建约定不一致 |
| 文档 API 检查 | 1 项差异 | FitProgress 文档遗漏 |
| 文档覆盖率检查 | 执行失败 | I06 目录切换后路径失效 |

历史 I06 已通过 14 项验收，包括 2772 个 E2E、59 个视觉回归和 294 个无障碍测试。本次规划没有重新运行完整浏览器矩阵，历史结果仅作为后续回归对照。

### 1.3 已确定的产品和技术决策

本方案采用以下约定，执行过程中保持一致。

1. 采用分阶段完整路线图，首轮集中解决现有质量问题。
2. 优先完善企业管理后台场景，随后完善 AI 工作台。
3. 根入口继续保持纯 JS，组件子路径和 Vapor 插件负责按需加载样式。
4. Table 保留浅响应式设计，业务更新数据时替换数组。
5. DeepSeek 担任本地 Lead，串行执行任务并负责本地集成。
6. 保持现有冻结工具链，禁止自行升级依赖、推送远程、发布 npm 或部署网站。

---

## 二、整体版本路线图

以下为建议里程碑，版本名称用于规划。Core 与 AI 继续独立维护版本号。

| 阶段 | 主题 | 主要交付内容 | 优先级 |
|---|---|---|---|
| Alpha.2 | 发布质量修复 | 样式、声明、示例、Table、消费测试 | P0 |
| Alpha.3 | 工程质量提升 | CI、覆盖率、性能、国际化 | P1 |
| Beta.1 | Core 能力补齐 | 日期、上传、布局、树形选择 | P1 |
| Beta.2 | 企业级组件增强 | Table、Form、Select、订单管理参考应用 | P1 |
| Beta.3 | AI 体验升级 | 流式性能、来源、操作、附件、历史会话 | P1 |
| RC.1 | 真实场景验收 | 双参考应用、迁移、兼容性、API 冻结 | P0 |
| Stable | 正式版准备 | 全量验收、发布说明、候选产物 | P0 |

推荐执行顺序：

```mermaid
flowchart TD
    A[当前 Alpha.1] --> B[Alpha.2 发布质量修复]
    B --> C[Alpha.3 工程质量提升]
    C --> D[Beta.1 Core 能力补齐]
    D --> E[Beta.2 企业级组件增强]
    E --> F[订单管理参考应用验收]
    F --> G[Beta.3 AI 体验升级]
    G --> H[AI 工作台参考应用验收]
    H --> I[RC.1 全面兼容性验证]
    I --> J[Stable 正式版候选]
```

每个阶段需要独立验收。验收未通过时，优先解决该阶段的问题，禁止带着已知阻塞问题进入下一阶段。

---

## 三、第一阶段 Alpha.2 详细执行任务

**这是交给 DeepSeek 后应立即执行的部分。**

本阶段暂缓新增业务组件，优先保证真实用户能够正确安装、构建和使用现有组件。

### 任务总表

| 任务编号 | 任务名称 | 依赖 | 完成标准 |
|---|---|---|---|
| U00 | 建立升级基线及任务管理 | 无 | 基线、任务卡、工作树就绪 |
| U01 | 修复发布包 TypeScript 声明 | U00 | 私有类型依赖归零 |
| U02 | 修复按需样式依赖 | U01 | 所有组件按需样式正确 |
| U03 | 修复文档示例与检查脚本 | U01、U02 | 所有公开示例独立构建通过 |
| U04 | 修复 Table 状态管理 | U00 | 高亮、选择、刷新行为正确 |
| U05 | 建立真实消费验收 | U01～U04 | 全量回归通过 |

实际执行采用 U00 → U01 → U02 → U03 → U04 → U05 串行顺序。

### U00　建立升级基线及任务管理

**目标**

为后续升级建立独立、可回溯的开发环境，避免历史任务状态和目录结构造成误判。

**执行步骤**

- [ ] 阅读项目根目录 `AGENTS.md`、原始重构计划、ADR-001～006、I06 最终验收报告。
- [ ] 检查当前分支、提交记录、工作区状态和已有 worktree。
- [ ] 以当前 `dev-vite8` 为基准建立新的本地升级集成分支 `fit2/u00-integration`，集成目录使用 `.worktrees/integration`。
- [ ] 新增 ADR-007，记录本轮样式契约、声明交付方式、Table 数据更新约定和阶段验收标准。
- [ ] 为 U00～U05 创建任务卡，填写实际基准 SHA、允许修改范围、测试命令、端口和依赖关系。
- [ ] 将本方案归档到 `docs/superpowers/plans/`，更新进度和交接记录。
- [ ] 核实历史任务清单中仍标记为 BACKLOG、READY 的任务，根据 I06 实际验收证据纠正状态，保留历史记录。

**基线命令**

```powershell
chcp 65001
git status --short --branch
git log -1 --oneline
git worktree list
node --version
pnpm --version

pnpm install --frozen-lockfile
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:coverage
pnpm build
pnpm test:package
pnpm test:treeshake
```

每条命令记录退出码。若实际 HEAD 已变化，基于当前代码重新确认问题，禁止将仓库重置回本方案的参考提交。

---

### U01　修复发布包 TypeScript 声明

**优先级 P0，建议首先完成。**

#### 当前问题

独立项目安装真实 tarball 后，执行以下类型导入。

```ts
import type { FitButtonProps } from '@geniusmanyxh/fit-ui'

const props: FitButtonProps = {
  size: 'md',
  color: 'primary',
}
```

当 `skipLibCheck: false` 时，评估环境产生 27 个 TS2307 错误。

- 26 个错误涉及未发布的 `@fit-internal/theme`。
- 1 个错误涉及未发布的 `@fit-internal/composables`。

当前消费测试开启了 `skipLibCheck`，导致部分类型错误无法被发现。非法尺寸和颜色也可能失去约束。

#### 修改范围

- `internal/build/src/index.ts`
- `internal/generators/src/index.ts`
- `packages/ui/src/` 中涉及公开类型的模块。
- `tests/treeshake/real-consumer.ts` 和新增声明消费测试。

#### 实施方案

- [ ] 先编写独立消费失败测试，复现 TS2307 和错误属性值未被拒绝的问题。
- [ ] 以现有内部主题类型作为唯一类型来源，在构建阶段生成包内自包含的公共声明模块。
- [ ] 通过 Core 根入口公开 `FitSize`、`FitColor`、`FitVariant`、`FitThemeMode`、`FitResolvedTheme`、`FitTeleportProps`。
- [ ] 将生成声明中的内部模块引用解析到包内相对声明，覆盖普通类型导入、类型再导出和 `import()` 类型表达式。
- [ ] 使用 TypeScript AST 检查发布声明依赖，避免通过简单字符串替换破坏类型。
- [ ] 保持内部包为 private，维持现有运行时依赖关系。
- [ ] 消费测试统一开启 `strict: true` 和 `skipLibCheck: false`。
- [ ] 同时检查 Core 单独安装、AI 单独安装、两个包共同安装三种场景。

禁止通过添加虚假的环境声明、放宽类型、增加无说明的 `any`、安装内部包等方式消除报错。

#### 类型回归样例

```ts
import type {
  FitButtonProps,
  FitColor,
  FitSize,
  FitVariant,
} from '@geniusmanyxh/fit-ui'

const size: FitSize = 'md'
const color: FitColor = 'primary'
const variant: FitVariant = 'solid'

const valid: FitButtonProps = { size, color, variant }

// @ts-expect-error 非法尺寸必须被拒绝
const invalidSize: FitButtonProps = { size: 'huge' }

// @ts-expect-error 非法颜色必须被拒绝
const invalidColor: FitButtonProps = { color: 'purple' }

// @ts-expect-error 非法变体必须被拒绝
const invalidVariant: FitButtonProps = { variant: 'custom' }
```

以上负向断言仅存在于类型测试夹具。

#### 验收标准

- [ ] 27 个已知声明错误归零。
- [ ] 两个包的所有公开入口完整类型检查通过。
- [ ] 所有非法属性测试均准确触发类型诊断。
- [ ] 发布声明不存在可解析的私有模块依赖。
- [ ] 消费项目无需使用工作区 alias 或内部依赖。
- [ ] 真实 tarball 安装后运行 `vue-tsc --noEmit` 返回 0。

---

### U02　修复按需样式与依赖关系

#### 当前问题

上一轮执行了 82 次独立消费构建，覆盖 41 个组件组及两种导入方式。

发现以下现象。

- README 推荐的根入口加 `/theme` 使用方式不能得到组件自身样式。
- Button 按 README 使用时实际高度约为 21px，设计默认值为 36px。
- Table 子路径缺少 Checkbox、Empty、Loading 等依赖组件样式。
- Chat 子路径缺少 BubbleList、Bubble、Sender、Prompts、Markdown 等依赖样式。

#### 冻结公开样式契约

| 使用方式 | 样式行为 | 定位 |
|---|---|---|
| `/button` 等组件子路径 | 自动加载主题、自身及依赖组件样式 | 默认推荐 |
| Vapor 自动导入插件 | 自动加载对应组件及依赖样式 | 推荐 |
| 包根命名导入 + `/style` | 全量样式 | 手动导入 |
| `/full` | 全量注册及全量样式 | 全量安装 |
| `/theme` | 仅公共主题令牌 | 主题定制 |

默认快速开始示例统一为：

```vue
<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
</script>

<template>
  <FitButton color="primary">你好 FitUI</FitButton>
</template>
```

根入口使用方式明确写为：

```ts
import { FitButton } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

#### 实施方案

修改构建管线，在构建过程中生成组件样式依赖图。

- [ ] 使用已有的 `@vue/compiler-sfc` 和 TypeScript AST 分析组件入口、SFC 和静态运行时导入。
- [ ] 根据组件清单识别组件之间的实际渲染依赖，兼容目录入口、`index` 和直接 `.vue` 导入。
- [ ] 排除纯类型引用、上下文、独立工具函数等不需要组件 CSS 的依赖。
- [ ] 使用确定性遍历计算传递依赖，先加载依赖样式，最后加载当前组件样式。
- [ ] 对重复依赖去重，检测循环依赖并输出完整依赖链。
- [ ] 保留每个组件独立的 `style.css`，通过子路径 JS 入口导入相应 CSS 文件。
- [ ] 保留根入口纯 JS、全量入口和动态导入的现有语义。
- [ ] 同步更新 README、安装说明、快速开始及迁移指南。

重点验证以下依赖关系。

```text
FitTable
├── FitCheckbox
├── FitEmpty
└── FitLoading

FitDialog / FitDrawer
└── FitButton

FitInput
└── FitIcon

FitAiChat
├── FitAiBubbleList
│   └── FitAiBubble
│       └── FitAiMarkdown
├── FitAiSender
└── FitAiPrompts
```

#### 验收标准

- [ ] 当前 41 个组件组的子路径消费均加载正确样式。
- [ ] Button 默认 md 高度为 36px。
- [ ] Table 单独导入时选择框、空状态、加载状态样式正常。
- [ ] Chat 单独导入时消息区、输入区、提示词及 Markdown 样式正常。
- [ ] 同一包内公共主题仅加载一次。
- [ ] 单独导入 Button 不引入 Table、Dialog、AI、Shiki。
- [ ] 异步导入 Table 时，相关组件样式保持异步加载。
- [ ] 明暗主题分别通过真实浏览器计算样式和截图验证。

按需测试中禁止预先引入全量样式掩盖缺陷。

---

### U03　修复文档示例复制与文档质量检查

#### 当前问题

文档中的 DemoFrame 直接展示并复制仓库内部示例源码。

实际复制后包含以下内部引用。

```ts
import { FitButton } from '../index'
import type { FitSize } from '@fit-internal/theme'
```

评估结果如下。

| 验证方式 | 构建通过 |
|---|---:|
| 原样复制 | 0/105 |
| 转换公共导入路径 | 103/105 |
| 补齐内部图标和类型 | 105/105 |

最后一项属于临时验证结果，仍需 U01 完成后执行严格类型检查。

#### 实施方案

建立统一的公开示例源码转换机制。

```text
组件 examples/*.vue
        │
        ├── Playground 原始示例
        │
        └── 构建期公开源码转换
                  ├── 文档查看源码
                  ├── 文档复制按钮
                  └── 独立消费测试
```

- [ ] 保留现有示例为唯一源码来源，避免维护两套示例。
- [ ] 在构建期根据组件 manifest 将内部组件引用转换为公开子路径。
- [ ] 类型导入统一转换到公开类型入口。
- [ ] Input features 示例内联 `searchIcon`、`userIcon` 数据。
- [ ] Menu collapse 示例内联所需图标数据。
- [ ] Avatar、Tag 的三个内部主题类型示例改用公开类型。
- [ ] 修改 DemoFrame 的展示和复制逻辑，使两者使用同一份转换结果。
- [ ] 遇到未支持的内部引用时构建失败，报告组件名称、示例名称和原始路径。
- [ ] 保留 VitePress 独立 Vue 3.5 运行时与 Playground Vapor 应用的现有隔离。

#### 同步修复本次新发现的问题

| 问题 | 修复要求 |
|---|---|
| `check-coverage.mjs` 错误地向上多取一级目录 | 从实际仓库根读取迁移清单 |
| FitProgress 缺少 `ariaLabel` 属性说明 | 补充类型、默认值“进度”和 `aria-labelledby` 行为 |
| 快速开始部分 SFC 未声明 vapor | 统一修正公开示例 |
| 多个组件页仍使用根导入配合 theme | 按 U02 样式契约统一更新 |
| README 的 1.x 源码位置说明过时 | 指向正确 Git 历史，1.x 参考提交为 `7959d1f` |

#### 验收命令

```powershell
pnpm --filter @fit-apps/docs check:api
pnpm --filter @fit-apps/docs check:coverage
pnpm docs:build
pnpm playground:build
```

#### 验收标准

- [ ] 当前全部 105 个示例均可在独立项目生产构建。
- [ ] 所有转换后的示例通过严格类型检查。
- [ ] 公开源码不依赖内部包、工作区路径和未发布图标数据。
- [ ] 文档 API 检查为零差异。
- [ ] 文档覆盖率检查正常执行且无缺页。
- [ ] 浏览器验证源码展示、复制、独立打开、主题切换和复制失败提示。
- [ ] 新增示例自动纳入测试，禁止将 105 写成固定上限。

---

### U04　修复 FitTable 核心状态管理

#### 已复现的问题

| 编号 | 问题 | 影响 |
|---|---|---|
| T01 | 同主键数据刷新后当前行高亮消失 | 用户失去当前操作位置 |
| T02 | 重复执行选中方法产生重复记录 | 批量操作数据可能错误 |
| T03 | 数据原地修改未即时刷新 | 使用者容易误解数据更新方式 |
| T04 | 选中集合可能保留旧行对象 | 后续操作可能使用旧字段 |

重点修改 `packages/ui/src/table/`，保留现有公开接口和排序事件契约。

#### 4.1 当前行管理

- [ ] 使用稳定行键管理当前行状态，避免依赖行对象引用。
- [ ] 当设置 `currentRowKey` 时，以受控主键为准。
- [ ] 同一主键替换为新对象后保持高亮。
- [ ] 数据暂时为空时不显示高亮，受控主键再次出现后恢复。
- [ ] 未提供 `rowKey` 时保留 WeakMap 对象身份方案与开发期警告。
- [ ] 非受控模式继续支持点击行及 `setCurrentRow()`。

#### 4.2 选中集合管理

采用按行键索引的选择状态，保留原始行对象作为事件载荷。

| 操作 | 预期行为 |
|---|---|
| 连续两次选中同一行 | 仅保留一条记录 |
| 连续两次取消同一行 | 第二次不触发变化事件 |
| 同主键数据刷新 | 更新为最新行引用 |
| 切换分页 | 保留其他页选中记录 |
| 当前页全选 | 合并当前页可选行 |
| 当前页取消全选 | 保留其他页已选记录 |
| `clearSelection()` | 清空全部选择 |
| 单选模式 | 新选择替换旧选择 |
| 禁用行 | 用户和命令式选择均不可新增该行 |

集合未变化时不重复发出 `selection-change`、`select` 或 `select-all`。

仅行内容刷新且主键集合不变时，静默更新对象引用。业务切换查询条件时，由业务调用 `clearSelection()` 明确重置选择范围。

#### 4.3 数据响应式约定

继续使用 `shallowRef` 和浅层消费方式，保留原始行、列事件引用。

推荐业务代码：

```ts
const rows = shallowRef<Order[]>([])

function updateOrder(updated: Order) {
  rows.value = rows.value.map((row) =>
    row.id === updated.id ? updated : row,
  )
}

function addOrder(order: Order) {
  rows.value = [...rows.value, order]
}
```

文档明确说明深层字段原地修改及 `push()` 不属于当前支持的数据刷新契约。

#### 4.4 回归测试

- [ ] 受控当前行首次定位、异步加载、同主键刷新。
- [ ] 当前行主键不存在及重新出现。
- [ ] 重复选中、重复取消、全选、半选、单选。
- [ ] 跨页选择、排序后选择、当前页全选及取消。
- [ ] 禁用行、数据清空和重新加载。
- [ ] 操作事件返回最新原始对象引用。
- [ ] 保留 `ascending → descending → 取消` 行为，旧 `sort` 事件在取消时继续保持静默。
- [ ] 运行 Table 渲染和排序性能回归。

```powershell
pnpm test:unit packages/ui/src/table

pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 table-pagination
```

---

### U05　建立真实发布包消费验收体系

本任务负责整合前四项成果，防止工作区测试全部通过后仍出现用户安装问题。

#### 测试架构

```text
构建 Core / AI
       ↓
pnpm pack 真实 tarball
       ↓
独立消费项目安装
       ↓
类型检查 → 生产构建 → 浏览器渲染
       ↓
样式检查 → 交互检查 → 体积检查
```

复用现有 `tests/package` 和 `tests/treeshake` 基础设施。

新增以下根命令，由 Lead 实现并维护。

| 新增命令 | 职责 |
|---|---|
| `pnpm test:consumer:types` | 真实包公开声明及正负类型测试 |
| `pnpm test:consumer:styles` | 组件样式、依赖、主题及浏览器验证 |
| `pnpm test:consumer:examples` | 全部公开示例独立构建及类型检查 |
| `pnpm test:consumer` | 串行执行上述完整消费验证 |
| `pnpm verify:release` | 原有 verify、覆盖率、消费验证、文档检查及性能验收 |

独立消费项目须脱离 monorepo 的模块解析环境，不继承根项目 `tsconfig`、路径别名或隐式依赖。缓存键包含 tarball、消费清单和工具版本，安装失败时清理本轮不完整缓存。

#### Alpha.2 最终验收

| 验收项 | 目标 |
|---|---:|
| TypeScript 私有模块解析错误 | 0 |
| 已有 41 组组件按需样式正确 | 100% |
| 已有 105 个示例独立构建通过 | 100% |
| 示例严格类型检查通过 | 100% |
| Table 已知状态回归 | 全部通过 |
| 文档 API 差异 | 0 |
| 文档缺页 | 0 |
| 原有单元测试及新增回归 | 全部通过 |
| 新增跳过测试 | 0 |
| 未授权依赖升级 | 0 |

完成后生成 Core `2.0.0-alpha.2`、AI `1.0.0-alpha.2` 的本地候选方案及 Changeset，保留两包独立版本线。实际版本变更由 Lead 按验收结果统一处理。

---

## 四、第二阶段 Alpha.3 工程体系升级

### E01　优化 CI 持续集成

当前 CI 的 push 分支仍限于 `fit2/**`，实际交付分支已经是 `dev-vite8`。同时缺少明确的浏览器环境准备步骤。

需要修改 `.github/workflows/fit2-ci.yml` 和验证脚本。

| 流程 | 执行内容 |
|---|---|
| PR 检查 | Lint、格式、类型、单测、覆盖率、构建、消费测试、关键浏览器冒烟 |
| 集成分支检查 | 完整包检查、Tree Shaking、文档构建、浏览器回归 |
| 夜间检查 | 三浏览器、四视口、视觉、无障碍、全部示例 |
| 固定设备性能检查 | 八项现有性能场景及新增专项场景 |
| 发布候选检查 | `verify:release` 全部项目 |

执行要求：

- 覆盖 `dev-vite8`、`fit2/**` 和相关 PR。
- 将根测试配置、构建配置、Changesets 配置及工作区配置纳入变更检测。
- 使用冻结版本的 Playwright 安装浏览器与所需系统依赖。
- 修正 Changesets 使用旧 `fit2/integration` 基准分支的问题，统一对照 `dev-vite8`。
- 保留原有 `pnpm verify` 全量验收能力。
- 共享消费夹具的任务串行执行，禁止并发覆盖构建目录。
- 失败时保留测试报告、截图、trace 和实际退出码。

### E02　提高测试覆盖质量

| 指标 | 当前 | 最低要求 | 后续目标 |
|---|---:|---:|---:|
| Statements | 93.01% | 90% | 95% |
| Lines | 93.41% | 90% | 95% |
| Functions | 96.64% | 90% | 97% |
| Branches | 85.66% | 85% | 90% |
| 公共工具 Lines | 部分 76.92% | 95% | 98% |

优先补充以下测试。

1. `demo-protocol.ts` 各合法消息类型、错误版本、错误来源字段和非法载荷。
2. Table 状态集合及跨页操作。
3. Form 异步校验竞态。
4. Select 键盘、搜索和异步状态。
5. 弹层嵌套、焦点恢复、事件监听器释放。
6. Markdown 异步高亮失败和组件卸载。
7. 真实发布包声明、样式及示例消费。

公共工具增加独立的 95% 行覆盖率检查，禁止通过扩大排除范围提高覆盖率。

### E03　性能基准制度化

保留原有八个性能场景和 10% 的中位数退化限制。

完成 Q03 遗留的三项工作。

- **M1**：为缺少负载验证的场景增加执行后断言，确保实际完成预期渲染和更新。
- **M2**：统一中位数及 P95 口径，预热 3 次、正式 10 次，记录上中位数和样本最大值对应的 P95。
- **M3**：完善消费项目安装失败后的缓存清理和重新安装过程。

新增性能场景：

| 场景 | 测试内容 |
|---|---|
| Table 大数据 | 1000、5000、10000 行渲染和排序 |
| Table 批量操作 | 多选、全选、刷新及跨页状态 |
| Select 大列表 | 1000、10000 项筛选与键盘导航 |
| Form | 100 个字段校验和局部更新 |
| AI Markdown | 长文本、代码块、表格混合流式输出 |
| AI BubbleList | 100、500、1000 条历史消息 |

新场景先建立真实基准，记录设备、浏览器、数据规模和样本，再决定性能门槛。禁止自动覆盖现有 baseline。

### E04　国际化体系

现有 `FitConfigProvider.locale` 已具备语言标记传递基础，但大量组件文案仍然固定为中文。

新增类型化文案字典，首批支持 `zh-CN` 和 `en-US`。

- 默认语言保持 `zh-CN`。
- 支持嵌套 Provider 和运行时切换。
- 组件显式传入的文案优先于语言字典。
- 未识别语言回退中文。
- 覆盖 Pagination、Table、Select、Form、Dialog、空状态、加载状态、ARIA 标签和 AI 组件。
- AI 包具备独立语言配置能力，避免强制安装 Core。
- 增加中英文、长文案布局、语言切换及读屏标签测试。

### E05　设计系统完善

保留现有深海青设计语言，集中提高一致性。

- 统一尺寸、字号、间距、圆角、阴影和动效语义变量。
- 补齐 Focus、Hover、Active、Disabled、Loading、Readonly、Error 状态。
- 检查暗色模式下的边框、文本、浮层及禁用状态。
- 验证品牌色切换对组件及 Teleport 内容的传递。
- 支持减少动态效果的用户偏好。
- 建立组件状态展示矩阵，与视觉回归和主题编辑器共用。

---

## 五、第三阶段 Beta.1 基础组件能力补齐

建议按照真实管理系统的使用频率开发。

### 5.1 新组件优先级

| 任务 | 新组件 | 主要能力 | 优先级 |
|---|---|---|---|
| B01 | FitDatePicker | 单日期、禁用日期、快捷选择、清空 | P1 |
| B02 | FitDateRangePicker | 日期区间、双面板、快捷范围 | P1 |
| B03 | FitTimePicker | 时分秒、步长、时间限制 | P1 |
| B04 | FitUpload | 文件列表、拖拽、进度、取消、重试 | P1 |
| B05 | FitSpace | 水平垂直间距、换行、对齐 | P1 |
| B06 | FitGrid / FitGridItem | 响应式布局、跨列、间距 | P1 |
| B07 | FitTree | 展开、选择、复选、懒加载 | P2 |
| B08 | FitTreeSelect | 树形选择、搜索、多选 | P2 |
| B09 | FitCascader | 多级联动、异步加载 | P2 |
| B10 | FitLayout | Header、Aside、Main、Footer | P2 |

执行顺序优先 B01～B06。B07～B10 在订单管理参考页的需求验证后进入独立开发批次。

### 5.2 日期与时间组件

首版采用明确的本地日历值约定。

```ts
type FitDateValue = string | null

type FitDateRangeValue = [string, string] | null

type FitTimeValue = string | null
```

- 日期默认使用 `YYYY-MM-DD`。
- 时间默认使用 `HH:mm:ss`。
- 支持 `v-model`、`v-model:open`、`disabled`、`readonly`、`clearable`、`size`、`status`。
- 日期范围结束时间不得早于开始时间。
- 覆盖闰年、月末、跨年、键盘操作、禁用日期和 Form 校验。
- 避免日期字符串经过 UTC 转换产生日期偏移。
- 首版不绑定第三方日期库。确需依赖时按项目申请流程处理。

### 5.3 文件上传组件

FitUpload 负责文件选择、列表展示、操作状态和无障碍交互。实际上传请求由业务注入。

建议公开能力：

```ts
type FitUploadStatus =
  | 'ready'
  | 'uploading'
  | 'success'
  | 'error'
  | 'cancelled'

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

支持文件数量和大小限制、类型过滤、拖拽、多选、自定义上传方法、取消、重试和移除。

使用 `AbortSignal` 传递取消信号，卸载后禁止异步回写。覆盖重复文件、部分失败、取消后迟到响应和上传中的表单提交。

### 5.4 新组件统一交付要求

所有新组件必须包含：

- [ ] 组件源码、类型、元数据和独立入口。
- [ ] Tokens 和主题样式。
- [ ] API 中文 JSDoc。
- [ ] 基础、进阶及异常状态示例。
- [ ] Props、Events、Slots、Expose 和双向绑定测试。
- [ ] 键盘交互与无障碍验证。
- [ ] 明暗主题及移动端视觉验证。
- [ ] 真实 tarball 子路径消费。
- [ ] 自动导入、Tree Shaking、文档导航及可复制示例验证。

---

## 六、第四阶段 Beta.2 企业级核心组件增强

### C12　FitTable 企业级能力升级

Table 建议作为 Core 包重点打磨的旗舰组件。

| 功能 | 实施要求 | 优先级 |
|---|---|---|
| 远程排序 | 支持业务控制排序及取消排序 | P1 |
| 受控选择 | 支持外部维护已选键集合 | P1 |
| 固定列 | 左固定、右固定、横向滚动 | P1 |
| 列宽调整 | 拖动、最小宽度、事件通知 | P2 |
| 泛型类型 | 提供行类型与列配置关联 | P1 |
| 树形数据 | 展开、子节点、异步加载 | P2 |
| 虚拟滚动 | 大数据量下按可见区域渲染 | P2 |
| 行展开 | 展开详情与受控展开键 | P2 |
| 列配置 | 显示隐藏、顺序调整、持久化示例 | P2 |

新增接口优先采用兼容扩展。

```ts
interface FitTableEnhancement {
  remoteSort?: boolean
  selectedRowKeys?: (string | number)[]
  expandedRowKeys?: (string | number)[]
  virtual?: boolean
  rowHeight?: number
}
```

新增 `sort-change` 事件，载荷为 `FitTableSortState | null`，取消排序时传递 `null`。保留现有 `sort` 事件行为。

- `remoteSort` 开启时仅通知业务，禁止对当前页数据再次排序。
- 分页继续由 `FitPagination` 组合完成。
- 首版虚拟滚动要求固定行高，合并单元格及不定高展开行使用普通渲染模式并提供开发期提示。
- 先完成性能基准，再验收虚拟滚动的收益。
- 默认关闭新增高级功能，保证现有使用方式兼容。

### C13　FitForm 表单能力增强

重点解决复杂业务表单的开发体验。

- 嵌套字段路径，例如 `user.address.city`。
- 数组字段及动态增删。
- 动态规则与条件校验。
- 局部校验、清除校验、重置初始值。
- 多字段关联校验。
- 异步校验竞态保护。
- 提交失败定位到首个错误字段。
- Drawer、Dialog 内表单联动。
- 新日期、上传和树形选择组件接入现有 Form 上下文。

继续保留现有规则引擎。增加嵌套访问时，明确禁止访问对象原型相关路径。

### C14　FitSelect 增强

重点增加：

- 远程搜索。
- Loading 和请求错误状态。
- `readonly`。
- 搜索防抖示例。
- 大列表虚拟滚动。
- 自定义选项及已选项展示。
- 已选项在远程结果替换后的标签保留。
- 多选标签折叠。

建议增加 `remote`、`loading`、`readonly` 属性和 `search` 事件。请求、取消及迟到响应判断由业务层负责，组件维护输入法组合、键盘和选择交互。

### C15　订单管理参考应用

新增独立参考应用 `apps/admin-example/`，用于验证组件库在企业项目中的实际可用性。

必须完成以下业务流程。

```text
订单列表
  ├── 关键词搜索
  ├── 日期范围筛选
  ├── 远程客户选择
  ├── 服务端排序及取消排序
  ├── 分页及跨页勾选
  ├── 批量操作
  ├── Drawer 编辑订单
  ├── Form 校验
  ├── 附件上传
  └── 保存并刷新列表
```

技术要求：

- 使用真实公开包 API，并通过 tarball 独立消费验证。
- 使用本地模拟数据和可控制的异步请求。
- 禁止导入 FitUI 内部源码、私有包和未公开工具。
- 覆盖正常、空数据、加载中、请求失败、重试、保存失败和请求乱序。
- 支持亮色、暗色及四档视口。
- 验证一次完整的筛选、编辑、上传、保存、刷新流程。

该应用同时作为后续组件开发的集成回归项目。

---

## 七、第五阶段 Beta.3 AI 组件体系升级

### 7.1 产品定位

FitAI 继续提供模型无关的 AI 交互组件，保持独立安装能力。

模型调用、鉴权、网络请求、持久化及业务工具执行由应用层负责。

### 7.2 新增 AI 组件

| 组件 | 功能 | 优先级 |
|---|---|---|
| FitAiActions | 复制、重试、反馈、自定义操作 | P1 |
| FitAiSources | 来源引用、文档信息、引用跳转 | P1 |
| FitAiAttachments | 图片和文件展示、移除、状态 | P1 |
| FitAiConversations | 历史会话、分组、切换、重命名 | P1 |
| FitAiWelcome | 空会话欢迎区域 | P2 |
| FitAiThinking | 展示业务提供的公开进度与摘要 | P2 |
| FitAiToolCall | 工具调用状态及结果展示 | P2 |
| FitAiSuggestion | 后续问题与推荐操作 | P2 |

所有新增组件通过可选属性、事件和插槽组合，保持现有 `FitAiMessage` 字段兼容。

### 7.3 Markdown 性能优化

当前 Markdown 内容变化时会重新执行全文解析，需要针对长回答和高频流式更新进行优化。

- [ ] 分别测量纯文本、长代码块、表格及混合 Markdown 的解析和渲染成本。
- [ ] 合并同一帧内的连续流式更新。
- [ ] 缓存已经稳定完成的内容块。
- [ ] 对仍在生成的尾部内容进行增量处理，无法保证解析一致性时回退完整解析。
- [ ] 避免重复高亮未变化的代码块。
- [ ] 高亮库继续动态加载，未包含代码块时保持零高亮依赖请求。
- [ ] 保留异步竞态保护、卸载清理及加载失败的纯文本降级。
- [ ] 对每组增量输入比较最终结果与一次性完整解析结果。

上一轮测得 Markdown 全部异步 JS 约 1.95 MB gzip，首次 JavaScript 代码高亮实际新增请求文件合计约 254 KB gzip。后续验收分别统计首屏、首次高亮和全部异步资源，避免混用这三个指标。

### 7.4 BubbleList 长会话优化

- 支持向上加载历史消息。
- 历史消息插入后保持原有阅读位置。
- 用户主动上滚后暂停自动跟随。
- 新消息到达时提供回到底部按钮。
- 支持大规模消息列表的分批渲染。
- 测量可变高度消息的滚动表现后，再引入虚拟列表。
- 保留以消息 ID 为稳定键的更新机制。

### 7.5 AI 工作台参考应用

新增 `apps/ai-workspace-example/`。

完整验证以下流程：

- 新建及切换会话。
- 输入消息、快捷提示词与附件。
- 模拟流式回答。
- 停止生成并保留已有内容。
- 错误提示及重新生成。
- Markdown、代码块和来源引用。
- 历史消息上翻与阅读位置保持。
- 会话切换后旧请求不再更新当前会话。

示例使用本地模拟流式数据，无需模型 API Key 或真实后端。

---

## 八、RC 与 Stable 验收标准

### 8.1 RC.1 发布候选

进入 RC 前完成以下事项。

- [ ] 冻结公开组件名称、属性、事件、插槽及类型。
- [ ] 对 Core 和 AI 生成公开 API 清单，建立变更对比检查。
- [ ] 审计所有公开包声明和 exports。
- [ ] 重新核对原有 43 个公开导出的迁移结果及 332 条旧测试对应关系。
- [ ] 提供一个可运行的 1.x → 2.0 迁移参考项目。
- [ ] 完成订单管理和 AI 工作台完整流程验收。
- [ ] 输出真实验证过的工具链和浏览器兼容矩阵。
- [ ] 提供升级指南、常见问题、版本变更说明及已知限制。

### 8.2 正式版质量门槛

| 分类 | 验收要求 |
|---|---|
| 功能 | P0、P1 已排期功能全部验收 |
| 类型 | 公开声明完整检查零错误 |
| 文档 | 已交付组件覆盖率 100% |
| 示例 | 可复制示例独立构建通过率 100% |
| 单元测试 | 全部通过 |
| 浏览器 | Chromium、Firefox、WebKit |
| 响应式 | 1440、1280、768、390 四档视口 |
| 视觉 | 明暗主题回归通过 |
| 无障碍 | 无新增严重问题，键盘操作通过 |
| 性能 | 固定环境下中位数退化不超过 10% |
| 按需加载 | 无无关组件及样式残留 |
| 生命周期 | 计时器、监听器、观察器和异步任务完成清理 |
| 发布包 | 无私有运行时依赖、无工作区协议残留 |

最终候选版本目标为：

- `@geniusmanyxh/fit-ui@2.0.0`
- `@geniusmanyxh/fit-ai@1.0.0`

正式版候选前重新评估项目冻结的 Vue 3.6 RC 运行时与兼容性。任何版本解冻必须经过新的 ADR 和独立回归验证。

公开发布、正式标签、远程推送和线上部署全部由项目负责人决定。

---

## 九、DeepSeek 必须遵守的执行规范

### 9.1 技术约束

严格遵守仓库现有 `AGENTS.md` 和 ADR。

| 技术 | 冻结版本 |
|---|---|
| Node.js | 24 |
| pnpm | 10.27.0 |
| Vue | 3.6.0-rc.20 |
| @vue/compiler-sfc | 3.6.0-rc.20 |
| Vite | 8.4.5 |
| @vitejs/plugin-vue | 6.1.2 |
| Vitest | 4.1.12 |
| TypeScript | 5.9.3 |
| vue-tsc | 3.4.4 |
| VitePress | 2.0.0-alpha.21 |
| Playwright | 1.66.1 |

其他工具版本按 ADR-001 执行。

强制要求：

- 所有发布组件使用 `<script setup lang="ts" vapor>`。
- 应用使用 `createVaporApp()`。
- 禁止 VDOM 回退、JSX 渲染、VNode 解析和发布包内互操作插件。
- 保留项目自研 Vapor 自动导入插件。
- 保留 Vitest 的 Vue 全链 ESM alias 配置。
- 双向绑定使用 `defineModel()`，提交更新后的事件使用本地下一值，避免同步读回旧值。
- 组件样式使用 Design Tokens。
- TypeScript strict 和 `noUncheckedIndexedAccess` 保持开启。
- 中文 JSDoc，UTF-8、LF、两空格缩进、单引号、无分号。
- 任何新增依赖必须记录包名、版本、用途及替代方案，由 Lead 集中处理。

### 9.2 Superpowers 开发流程

每项任务执行以下流程。

```text
阅读任务卡和已有实现
        ↓
确认需求与验收行为
        ↓
编写失败测试
        ↓
运行测试并记录失败证据
        ↓
最小实现
        ↓
测试通过与重构
        ↓
真实浏览器验证
        ↓
更新文档与示例
        ↓
需求符合性评审
        ↓
工程质量评审
        ↓
提交任务报告
        ↓
Lead 串行集成
```

DeepSeek 如果具备 Superpowers 技能，按任务使用 `brainstorming`、`writing-plans`、`test-driven-development`、`systematic-debugging` 和 `verification-before-completion`。

如果执行环境没有安装这些技能，按照本方案明确列出的流程执行，并保留相同的测试与评审证据。

### 9.3 Git 管理

采用独立任务分支和 worktree。

| 任务 | 分支 | Worktree |
|---|---|---|
| U00 | `fit2/u00-integration` | `.worktrees/integration` |
| U01 | `fit2/u01-public-types` | `.worktrees/u01` |
| U02 | `fit2/u02-style-deps` | `.worktrees/u02` |
| U03 | `fit2/u03-doc-examples` | `.worktrees/u03` |
| U04 | `fit2/u04-table-state` | `.worktrees/u04` |
| U05 | `fit2/u05-consumer` | `.worktrees/u05` |

每个任务从已通过验收的本地集成分支创建。

- 独立安装依赖，禁止共享 node_modules。
- 由 Lead 在 integration worktree 串行执行 `merge --no-ff`。
- 每个任务只修改任务卡允许范围。
- 只暂存明确列出的文件，禁止 `git add .`。
- 保留历史证据和其他人的工作区修改。
- 不擅自合并至 `dev-vite8`，最终交付停留在本地升级集成分支。

提交信息示例：

```text
fix(build): 修复公开声明引用内部类型包的问题
fix(style): 补齐组合组件按需样式依赖
fix(docs): 修复示例复制后的公开导入路径
fix(table): 修复同主键刷新与重复选中问题
test(consumer): 增加真实发布包独立消费验证
```

### 9.4 每个任务的验收与报告

每项任务提交前执行：

```powershell
git status --short
git diff --check

pnpm lint
pnpm format:check
pnpm typecheck
```

随后执行本任务相关测试。每个阶段集成完成后运行：

```powershell
pnpm test:coverage
pnpm verify
pnpm test:perf
```

U05 完成后，使用新增的 `pnpm verify:release` 统一完成发布候选验收。

每个任务生成：

```text
docs/superpowers/reports/<任务编号>-report.md
```

报告必须包含以下内容。

1. 任务编号、分支、工作树、基准 SHA 和最终 SHA。
2. 原始问题及复现步骤。
3. 根因分析。
4. 实际修改范围。
5. 对公开 API 和兼容性的影响。
6. 测试命令、执行结果和退出码。
7. 浏览器验证及必要截图。
8. 性能及体积变化。
9. 两轮评审发现和修复结果。
10. 遗留问题与风险。
11. 提交记录。
12. `READY_FOR_REVIEW` 或 `BLOCKED` 状态。

禁止删除测试、跳过测试、降低覆盖率、忽略类型错误、无依据更新视觉快照或性能基准。

遇到需要突破冻结版本、修改既有架构约束或无法通过验收的问题时，保留复现和证据，明确标记 BLOCKED，继续完成不受影响的独立工作。

---

## 十、可直接发送给 DeepSeek 的启动指令

将本方案全文连同下面的指令一起交给 DeepSeek。

```text
你现在担任 FitUI 2.0 组件库的本地 Lead，
负责执行《FitUI 2.0 组件库全面优化升级与后续开发计划》。

项目目录为 F:\CodeSpace\FitUI。
当前交付分支为 dev-vite8。
方案参考基准为 625a4a4。

请首先完整阅读项目根目录 AGENTS.md、
FitUI 2.0 原始重构计划、ADR-001 至 ADR-006、
PROGRESS.md、HANDOFF.md 和 I06 最终验收报告。

当前项目已经完成 I06 仓库目录切换。
仓库根目录就是 FitUI 2.0 工作区，
历史资料中的 v2/ 前缀需要去除。

本次执行范围为 Alpha.2 阶段的 U00 至 U05。

请按顺序完成以下工作：

1. U00 建立独立升级集成分支、工作树和任务卡。
2. U01 修复发布包公开声明中的私有模块依赖。
3. U02 修复组件按需样式和传递依赖。
4. U03 修复文档示例复制、API 检查与覆盖率脚本。
5. U04 修复 Table 当前行、选中集合和刷新行为。
6. U05 建立真实 tarball 独立消费及发布候选验收。

采用串行开发模式，每项任务均需执行 TDD，
先复现问题，再实现修复，最后完成两轮评审。

保留根入口纯 JS 约定。
组件子路径和 Vapor 自动导入插件负责按需样式。
根入口显式搭配 /style 使用完整样式。

Table 保留浅响应式设计，
业务通过替换数组刷新数据。
修复同主键刷新后的高亮和重复选中问题，
保留跨页选择及原始行引用契约。

严格遵循现有 Vapor 强制规范和冻结依赖版本。
不得回退 VDOM，不得自行升级工具链，
不得通过 skipLibCheck、any、删除测试、
降低覆盖率或修改性能基准掩盖问题。

每次任务完成后，更新任务状态、
PROGRESS、HANDOFF 和独立任务报告。

所有结果必须提供实际执行证据，
区分已通过、未执行、失败和阻塞的检查。

允许在本地创建任务分支、独立 worktree、
提交任务范围内的代码及进行本地集成。
禁止推送远程、npm 发布、正式打标签和线上部署。

Alpha.2 全部任务完成后，
执行完整质量验收并输出阶段总结报告，
列出实际解决的问题、剩余风险、
测试统计、产物检查及下一阶段建议。

本轮验收范围截止 U05。
Alpha.3 及后续 Beta、RC、Stable 作为后续阶段计划，
分别建立任务卡并按阶段推进。
```

---

**最终建议**

第一轮开发资源应集中在发布包的真实可用性上。FitUI 已经具备 35 组 Core 组件、6 组 AI 组件以及较完整的测试基础，现阶段最值得投入的是消除用户接入过程中的样式、类型、文档和数据状态问题。

完成这一轮后，再围绕订单管理系统和 AI 工作台两个完整项目持续完善组件能力。这两套参考应用也将成为判断 FitUI 是否具备正式版交付能力的重要依据。

本方案为规划与交接成果，尚未修改仓库代码、创建任务分支或执行版本发布。
