# HANDOFF — FitUI 2.0 会话交接

## 基准与分支

- 原始基线（1.x 对照）：`f50d02d44229`；实际开发起点：`a1b194cd20a6966fc7174b55131b8cfe1498c46e`（dev-vite8 HEAD）
- 集成分支：`fit2/integration`，Worktree：`H:\MyCodeSpace\FitUI\.worktrees\integration`
- `.worktrees/` 已入 `.git/info/exclude`；后续 Lead 在集成分支根 .gitignore 正式维护
- 主工作区停留 dev-vite8 保留 1.x 源码对照，不在其中开发

## 已核实并冻结的版本（npm view 实测，2026-12-23）

- vue / @vue/compiler-sfc：3.6.0-rc.20（vue 包自带同版本 runtime-vapor 与 compiler-sfc，vue 导出 ./compiler-sfc）
- vite：8.4.5；@vitejs/plugin-vue：6.1.2（peer vue ^3.6.0-rc.15 ✓、vite ^8 ✓；vapor 支持方式待装包后查源码验证）
- vitest：4.1.12（peer vite ^8 ✓；勿用 npm latest 5.x）；@vitest/coverage-v8 同版本
- vue-tsc：3.4.4（peer typescript >=5.0.0）；typescript 锁 5.9.3（npm latest 已是 7.1.2 原生版，vue-tsc 兼容性未验证，禁用）
- vitepress：2.0.0-alpha.21（自带 vue ^3.5.43 + vite ^8.3.4，与 Vapor 应用版本边界隔离，docs 不用 catalog vue）
- 辅助：jsdom 31.3.0、unplugin-vue-components 32.1.0、oxlint 1.99.0、oxfmt 0.84.0、@playwright/test 1.66.1、@changesets/cli 3.2.0、axe-core 4.14.1
- Node 24.12.0 / pnpm 10.27.0；@types/node 未定（安装时查 npm view @types/node@24 最新再补）

## 阶段 0 已完成

- 集成 worktree 建立；计划已完整阅读（2227 行，后续按章节分段读）
- v2/ 全部骨架完成：根配置（pnpm-workspace catalog 含 @types/node 24.19.5、package.json 13.1 命令接口+pending.mjs、tsconfig、.gitignore、.oxlintrc.json、.oxfmtrc.json）；packages/ui|ai（@geniusmanyxh/fit-ui|fit-ai 2.0.0-alpha.0，publishConfig 切 dist）、theme|icons|composables|shared（@fit-internal/*，shared 禁 vue）；internal/build|generators|testing|config；apps/playground（createVaporApp+vapor SFC，FIT_PLAYGROUND_PORT??5100）、docs（vitepress，FIT_DOCS_PORT??5200，components/ai 占位页）、benchmark；tests/fixtures/vapor-probe 完整夹具；tests 各目录
- pnpm install 完成（独立锁文件；注意本环境默认 frozen-lockfile，改依赖用 --no-frozen-lockfile）
- vitest.config.ts：vue+@vue 全链正则 alias 到 esm-bundler + deps.inline（Node 入口无 Vapor API，详见 ADR-001 第2条，不得回退）；tests/unit/vapor-probe.test.ts + probe-host.vue
- 技术验证通过（证据见 ADR-001）：test:unit 4/4、typecheck 0错、probe:build（CSS 分割 dist/style.css）、playground:build（gzip 16.87kB 基线）、docs:build 2.9s、lint/format 全过
- docs/superpowers/decisions/ADR-001-toolchain-versions.md 已写（版本冻结+兼容矩阵+Vapor defineModel 同步读回陷阱）

## 阶段 0 完成（全部步骤）

- 步骤1/2：浏览器实测 PASS；auto-import 负面结论（ADR-001 第 8 条）；verify.mjs 7/7 PASS；
  fit2-ci.yml；根 .gitignore 加 .worktrees/
- 步骤3：AGENTS.md（根）；specs/{architecture,design-system,migration-inventory}.md；
  plans/execution-plan.md；tasks/{TASKS,P01,P02,P03}.md。
  迁移基线已核实：34 目录/43 导出/332 用例（35 文件，位于 packages/fit-ui/src/F*/__tests__/；
  packages/fit-test 是演示应用不含测试）
- 步骤4：阶段0已按 Conventional Commits 中文提交至 fit2/integration
- 步骤5：p01/p02/p03 worktree 已建，3 个 general-purpose 子代理并行派发
  （P01=Agent A 端口 5101/5201/5301；P02=Agent B 5102/5202/5302；P03=Agent C 5103/5203/5303）

## 阶段 1 进行中的关键约定

- 任务卡 tasks/P0{1,2,3}.md 是子代理唯一任务依据（allowed_paths 严格限制）。
- v2/vitest.config.ts 所有权阶段1移交 P03（ADR-001 第2条 alias/inline 不得回退）。
- v2/package.json scripts 接线：P01/P03 在交付报告列清单，Lead 集成时接线。
- P01 用 tests/fixtures/build-probe 夹具验证管线，禁写 packages/ui|ai/src（P02 的
  config-provider 除外）；component.meta.ts 结构由 P01 定义并公布。
- P02 主题机制（data-fit-theme 属性约定）写入交付报告，P03 宿主工具与其对齐，集成时校准。
- 合并顺序 P02 → P03 → P01，--no-ff；每次合并后跑受影响测试，批次结束 pnpm verify。
- 子代理完成后 Lead 两轮评审（需求符合性/工程质量），必须看实际 diff+复跑关键验证。

## 恢复会话时

1. 读本文件 + PROGRESS.md + tasks/TASKS.md 状态表
2. `git worktree list`、各 worktree `git status --short --branch`、`git log --oneline -5`
3. 若子代理中断：查各 worktree 分支提交与 reports/P0*-report.md，按任务卡续派
   （Agent resume 或新代理带上任务卡+已完成进度）
4. 阶段1验收后按 plans/execution-plan.md 推进阶段2（C01/D01/D02）

## 关键计划章节行号（docs/FitUI 2.0 全面重构与多智能体协同开发计划.md）

- 架构/包边界/工具链 81-218；Vapor 规范/禁止项/迁移重点 219-313；目录/命名/API/TS 314-441
- 设计系统（色板/语义色/尺寸/tokens/主题 API）442-612；构建/按需加载 613-761
- 组件清单 C01-C11 762-831；AI 832-959；文档 960-1132；worktree/端口/所有权/任务卡 1133-1342
- 阶段 0-6 排期 1402-1622；测试/命令表/覆盖率/性能 1623-1784；提交规范 1785-1873；评审集成 1874-1968；CI/发布 1969-2050；交付报告模板 2051-2114；最终标准 2115-2227

## 恢复命令

```bash
cd /h/MyCodeSpace/FitUI
git worktree list
git -C .worktrees/integration status --short --branch
```