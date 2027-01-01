# AGENTS.md — FitUI 2.0 智能体开发规范

本文件是所有参与 FitUI 2.0 开发的智能体必须遵守的项目规范。
需求与验收依据：`docs/FitUI 2.0 全面重构与多智能体协同开发计划.md`（下称"计划"）。
架构决策：`docs/superpowers/decisions/`；进度：`docs/superpowers/PROGRESS.md`；
交接：`docs/superpowers/HANDOFF.md`；任务卡：`docs/superpowers/tasks/`。

> **I06 最终切换（已执行）**：`v2/` 已提升为仓库根目录，工作区根即仓库根；
> 1.x 源码保留在 `dev-vite8` 分支与 Git 历史。本文件中历史任务卡路径若含
> `v2/` 前缀，均按去掉前缀后的根目录路径理解。

## 一、角色与权限

- Lead（集成负责人）：任务分派、架构决策、公共配置、依赖与锁文件、串行 `--no-ff` 合并、阶段验收。
- 开发/评审智能体：最多 3 名并行，各持独立任务编号、分支、worktree，只在任务卡 `allowed_paths` 内修改文件。
- 只有 Lead 可以修改：仓库根配置、根 `package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、
  公共 tsconfig、`.github/workflows`、`.husky`、`AGENTS.md`、任务清单与架构规范。
- 新增依赖走申请制：向 Lead 报告包名、版本、用途、替代方案，由 Lead 统一安装并提交锁文件。
- 禁止推送远程、发布 npm、部署线上（需项目负责人授权）。
- 主工作区 `H:\MyCodeSpace\FitUI`（dev-vite8）保留 1.x 源码作迁移对照，只读，不在其中开发。

## 二、冻结版本（ADR-001，禁止自行升级）

vue / @vue/compiler-sfc 3.6.0-rc.20 · vite 8.4.5 · @vitejs/plugin-vue 6.1.2 ·
vitest 4.1.12（禁 5.x）· typescript 5.9.3（禁 6/7）· vue-tsc 3.4.4 ·
vitepress 2.0.0-alpha.21（docs 独立 vue 3.5 运行时，与 Vapor 应用隔离）·
jsdom 31.3.0 · oxlint 1.99.0 · oxfmt 0.84.0 · @playwright/test 1.66.1 ·
axe-core 4.14.1 · @changesets/cli 3.2.0。Node 24 / pnpm 10.27.0。

- 本环境 `pnpm install` 默认 frozen-lockfile；只有 Lead 改依赖时用 `--no-frozen-lockfile`。
- 各 worktree 在其根目录独立 `pnpm install`，独立 node_modules/产物/缓存，禁止链接共享 node_modules。

## 三、Vapor 强制规范（计划第三章）

- 所有发布组件 SFC 一律 `<script setup lang="ts" vapor>`；应用一律 `createVaporApp()`。
- 禁止：Options API、`getCurrentInstance()`、`instance.proxy`、`$el`、`h()`/VNode、JSX 渲染、
  解析 `slots.default()` VNode、`globalProperties`、`this`、VDOM 指令对象、发布包内 `vaporInteropPlugin`。
- 禁止为通过测试/构建隐式引入 VDOM 互操作或退回 Vue 3.5。
- **陷阱 1（ADR-001 第 3 条）**：Vapor `defineModel` 赋值后同步读回旧值。
  组件内必须用本地变量承载下一个值再 emit，参见 `tests/fixtures/vapor-probe/src/probe.vue`。
- **陷阱 2（ADR-001 第 2 条）**：vue 的 Node 入口不含 Vapor API。单测必须走
  根 `vitest.config.ts` 中 vue+@vue 全链 esm-bundler alias + `deps.inline`，此配置不得回退。
- **陷阱 3（ADR-001 第 8 条）**：unplugin-vue-components 32.1.0 对 Vapor 模板自动导入不兼容
  （Vapor codegen 生成 `createAssetComponent("Name")`，unplugin 的 resolveComponent 正则永不命中）。
  Vapor 自动导入必须用 P01 自研 enforce:pre SFC 源码级插件；unplugin 仅可用于 VDOM 消费侧。
- 双向绑定 `defineModel()`，默认 `modelValue`；弹层可见性 `v-model:open`。
- 所有计时器/监听器/观察器/异步任务必须有清理机制；派生状态用 `computed`，禁止 watch 重复维护。

## 四、编码与命名（计划第四章）

- 所有文件读写显式 UTF-8；LF、两空格缩进、单引号、无分号（oxfmt 强制）。
- TS strict + noUncheckedIndexedAccess；禁无说明 any/@ts-ignore；`import type` 引入类型。
- 组件 `Fit*` / AI `FitAi*`（PascalCase）；目录与 .vue 文件 kebab-case；CSS 类 `.fit-` BEM，
  状态类 `is-*`；CSS 变量 `--fit-`；注入键类型安全 Symbol。
- 公共类型：`FitSize = 'sm'|'md'|'lg'`（28/36/44px）、`FitColor`（primary/neutral/success/warning/danger/info）、
  `FitVariant`（solid/outline/soft/ghost/text）、`FitThemeMode`（light/dark/system）。
- 表单组件统一 `disabled/readonly/size/status`；`defineExpose()` 显式公开；公开 API 中文 JSDoc。
- 组件目录模板见计划 4.1：index.ts / *.vue / types.ts / component.meta.ts / style/{index,tokens}.css /
  **tests** / examples。禁止各组件智能体修改全局入口，导出与导航由生成器基于 component.meta.ts 统一生成。
- 组件样式只引用 Design Tokens / 语义变量，禁止硬编码颜色（规格见 specs/design-system.md）。

## 五、端口与测试资源（计划 10.4）

| 角色    | Playground | Docs | 测试服务 |
| ------- | ---------: | ---: | -------: |
| Lead    |       5100 | 5200 |     5300 |
| Agent A |       5101 | 5201 |     5301 |
| Agent B |       5102 | 5202 |     5302 |
| Agent C |       5103 | 5203 |     5303 |

环境变量 `FIT_PLAYGROUND_PORT` / `FIT_DOCS_PORT` / `FIT_TEST_PORT`，strictPort。
开发智能体 Vitest maxWorkers=2、Playwright workers=1；完整浏览器矩阵由 Lead 串行执行。

下一阶段（ADR-013）端口环境变量：`FIT_PLAYGROUND_PORT`、`FIT_DOCS_PORT`、`FIT_TEST_PORT`、
`FIT_GALLERY_TEST_PORT`、`FIT_ADMIN_TEST_PORT`、`FIT_AI_WORKSPACE_TEST_PORT`、`FIT_MIGRATION_TEST_PORT`、
`FIT_DOCS_PREVIEW_PORT`（未设置时 d03/d04/d05/docs/r01/q04 各 spec 保留各自历史默认 5356/5358/5359/5335/5379/5379）、
`FIT_AI_MOCK_PORT`（默认 5508，完整消费接线随 M5 A13）。
各变量未设置时维持仓库现行默认端口；会话按 ADR-013 冻结的 5500–5539 端口组表由 Lead 导出覆盖。

阶段 2 起按任务卡分配端口（ADR-003 第 5 节）：C01 dev 5104 / 测试 5314+5324；
D01 dev 5105 / 测试 5315+5325 / docs preview 5335；D02 dev 5106 / 测试 5316+5326。
Playwright 双 webServer（playground + component-gallery），画廊端口变量
`FIT_GALLERY_TEST_PORT`（默认 5310）；画廊侧 spec 用 test.use 覆盖 baseURL。

阶段 3/4 端口分配（dev / test / gallery_test，ADR-004 第 4 节、ADR-005 第 1 节）：

| 任务 | dev  | test | gallery_test | 备注                         |
| ---- | ---- | ---- | ------------ | ---------------------------- |
| C02  | 5107 | 5317 | 5327         | 已回收                       |
| C03  | 5108 | 5318 | 5328         | 已回收                       |
| C04  | 5109 | 5319 | 5329         | 已回收                       |
| C05  | 5110 | 5330 | 5340         |                              |
| C06  | 5111 | 5331 | 5341         |                              |
| C08  | 5112 | 5332 | 5342         |                              |
| C07  | 5113 | 5333 | 5343         |                              |
| C09  | 5114 | 5334 | 5344         |                              |
| C10  | 5115 | 5335 | 5345         | 5335 复用 D01 已退役预览端口 |
| C11  | 5116 | 5336 | 5346         |                              |
| D03  | 5117 | 5337 | 5347         | docs preview 5357            |
| Q01  | 5118 | 5338 | 5348         |                              |

阶段 5 端口分配（ADR-006 第 1 节）：

| 任务 | dev  | test | gallery_test | 备注              |
| ---- | ---- | ---- | ------------ | ----------------- |
| A01  | 5119 | 5360 | 5370         |                   |
| A02  | 5120 | 5361 | 5371         |                   |
| D04  | 5121 | 5362 | 5372         | docs preview 5358 |
| A03  | 5122 | 5363 | 5373         |                   |
| D05  | 5123 | 5364 | 5374         | docs preview 5359 |
| Q02  | 5124 | 5365 | 5375         |                   |

阶段 6 端口分配（任务卡 Q03/Q04/R01，阶段 6 启动 ADR 待冻结）：

| 任务 | dev  | test | gallery_test | 备注 |
| ---- | ---- | ---- | ------------ | ---- |
| Q03  | 5125 | 5366 | 5376         |      |
| Q04  | 5126 | 5367 | 5377         |      |
| R01  | 5127 | 5368 | 5378         |      |

## 六、TDD 与验收（计划第七、十三章）

每个功能：明确目标行为 → 写失败测试 → 确认因行为缺失而失败 → 实现 → 通过 → 重构 →
回归验证 → 文档示例 → 提交评审。禁止删测试/跳过/降覆盖率/忽略类型错误换取通过。
组件验收：Vapor 原生渲染、类型安全、Props/Events/Slots/双向绑定、明暗主题、
Hover/Active/Focus/Disabled/Loading、键盘与无障碍、生命周期清理、CSS 自动按需、
独立消费构建、文档交互。UI 组件必须真实浏览器验证，编译成功不等于完成。
覆盖率：Statements/Lines/Functions ≥90%、Branches ≥85%、公共工具 Lines ≥95%。

## 七、Git 提交（计划第十四章）

- Conventional Commits + 中文描述：`<type>(<scope>): <中文描述>`，标题 ≤100 字符，scope 小写短横线。
- 类型：feat/fix/refactor/perf/style/test/docs/build/ci/chore/revert；破坏性变更带 `BREAKING CHANGE`。
- 提交前：`git status --short`、`git diff --check`，工作区根 `pnpm lint && pnpm format:check && pnpm typecheck`
  及本任务单测。只暂存任务范围文件，禁止 `git add .`；禁止提交产物/缓存/调试日志。
- 证据归档例外（Lead 制度化，D03/Q01/D04/A03 先例）：`gate-logs/` 下只读门禁
  证据（`*.log` 日志与 `*.sha` 幂等哈希清单）允许任务代理 `git add -f` 归档**本任务
  产生**的证据；禁改/禁删他人证据，除此之外产物/缓存/调试日志一律禁提交。
- oxfmt 注意：新文件先 `pnpm exec oxfmt <file>` 格式化再跑 format:check。
- 分支 `fit2/<任务号小写>-<英文名>`；worktree 统一 `.worktrees/<任务号小写>`；
  合并只由 Lead 在 `.worktrees/integration` 执行 `merge --no-ff`。

## 八、交付报告（计划第十七章）

任务完成后在 `docs/superpowers/reports/<任务号>-report.md`（自己 worktree 内）提交交付报告：
任务信息（编号/分支/worktree/基准 SHA/最终 SHA）、完成内容、修改范围、测试证据（实际命令+结果）、
风险依赖、提交记录、状态 READY_FOR_REVIEW / BLOCKED。
禁止"应该可以/理论上没问题"；所有结论必须有实际执行证据。评审由 Lead 或独立评审智能体执行两轮
（需求符合性 + 工程质量），评审必须查看实际 diff 并复跑关键验证。

## 九、Windows 环境注意

- 终端 Git Bash / PowerShell；命令与路径写法跨平台；Node 脚本 fs 读写显式 'utf-8'。
- PowerShell 下先 `chcp 65001`；文件监听/软链接注意 Windows 差异（pnpm 用默认 hardlink 策略）。
- 端口占用先查再用；服务用完即停，交付前确认无残留进程。
