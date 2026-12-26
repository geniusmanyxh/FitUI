# U01 交付报告 — 修复发布包 TypeScript 声明

## 一、任务信息

| 项目     | 内容                                                                 |
| -------- | -------------------------------------------------------------------- |
| 任务编号 | U01（FitUI 2.0 Alpha.2，P0）                                         |
| 分支     | `fit2/u01-public-types`                                              |
| worktree | `F:/CodeSpace/FitUI/.worktrees/u01`                                  |
| 基准 SHA | `9f57093`（`fit2/u00-integration` 验收 tip）                         |
| 最终代码 SHA | `9e307a0`（代码 + 测试提交；报告提交为分支 tip，见 `git log`）  |
| 依据     | `AGENTS.md`、ADR-007 §2、`docs/superpowers/tasks/U01.md`、升级方案 U01 节 |
| 状态     | `READY_FOR_REVIEW`                                                   |

## 二、问题复现（TDD 红证据）

先新增独立消费测试 `tests/package/declarations.test.ts`（真实 `pnpm pack` tarball → 独立消费项目 → `strict: true` + `skipLibCheck: false` → `vue-tsc --noEmit`），在实现修复前执行：

```bash
cd /f/CodeSpace/FitUI/.worktrees/u01
pnpm exec vitest run --config tests/package/vitest.config.ts tests/package/declarations.test.ts
```

结果：退出码 `1`，`2 failed | 1 passed (3)`（Core 单独与两包共同失败；AI 单独已通过）。日志：`gate-logs/u01-red-declarations.log`。

Core 单独场景失败输出（节选）：

```text
dist/avatar/types.d.ts(1,30): error TS2307: Cannot find module '@fit-internal/theme' or its corresponding type declarations.
dist/badge/types.d.ts(1,31): error TS2307: Cannot find module '@fit-internal/theme' or its corresponding type declarations.
dist/button/types.d.ts(1,52): error TS2307: Cannot find module '@fit-internal/theme' or its corresponding type declarations.
...
dist/config-provider/config-provider.vue.d.ts(1,39): error TS2307: Cannot find module '@fit-internal/composables' or its corresponding type declarations.
...
src/regression-core.ts(4,3): error TS2305: Module '"@geniusmanyxh/fit-ui"' has no exported member 'FitColor'.
src/regression-core.ts(5,3): error TS2305: Module '"@geniusmanyxh/fit-ui"' has no exported member 'FitResolvedTheme'.
src/regression-core.ts(6,3): error TS2305: Module '"@geniusmanyxh/fit-ui"' has no exported member 'FitSize'.
src/regression-core.ts(7,3): error TS2724: '"@geniusmanyxh/fit-ui"' has no exported member named 'FitTeleportProps'. Did you mean 'FitAlertProps'?
src/regression-core.ts(8,3): error TS2305: Module '"@geniusmanyxh/fit-ui"' has no exported member 'FitThemeMode'.
src/regression-core.ts(9,3): error TS2305: Module '"@geniusmanyxh/fit-ui"' has no exported member 'FitVariant'.
src/regression-core.ts(22,1): error TS2578: Unused '@ts-expect-error' directive.
src/regression-core.ts(25,1): error TS2578: Unused '@ts-expect-error' directive.
src/regression-core.ts(28,1): error TS2578: Unused '@ts-expect-error' directive.
```

- 每个失败场景精确复现 **27 个 TS2307**：26 个 `@fit-internal/theme` + 1 个 `@fit-internal/composables`（与任务卡一致）。
- 同时复现 6 个公开类型缺失（TS2305/TS2724）与 3 个 `@ts-expect-error` 未使用（TS2578）：非法 `size: 'huge'`、`color: 'purple'`、`variant: 'custom'` 因类型退化为 `any` 而未被拒绝。
- 红日志总计：52 个 theme TS2307 + 2 个 composables TS2307（两个失败场景各 27 个）、6 个 TS2578。

## 三、根因

1. `packages/ui/src/**/types.ts`、`context.ts` 与 `.vue` 源码直接 `import type` 私有工作区包 `@fit-internal/theme`、`@fit-internal/composables`；`vue-tsc` 将模块说明符原样写入 `dist/**/*.d.ts`（修复前 `packages/ui/dist` 共 34 处内部模块说明符：33 处 theme + 1 处 composables，覆盖普通类型导入与 `import("@fit-internal/theme").FitColor` 类型表达式）。
2. `@fit-internal/theme`、`@fit-internal/composables` 为 `private: true` 的内部包，不随 tarball 发布；独立消费项目无法解析这些模块，`skipLibCheck: false` 下产生 TS2307。
3. 既有消费测试（`tests/fixtures/consumer/template/tsconfig.json` 与 `tests/treeshake/real-consumer.ts`）开启 `skipLibCheck: true`，掩盖了声明错误；未解析类型退化为 `any`，导致非法 `size/color/variant` 失去约束。
4. Core 根入口未导出 `FitSize`、`FitColor`、`FitVariant`、`FitThemeMode`、`FitResolvedTheme`、`FitTeleportProps`。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `internal/build/src/index.ts` | 构建期以 TypeScript AST 从 `packages/theme/src/types.ts` 与 `packages/composables/src/config-context.ts` 提取声明，生成包内自包含 `src/types.ts`；以 AST 定位并改写发布声明中的内部模块说明符为包内相对 `types`（覆盖 `import`、`export ... from`、`import()` 类型表达式、`import =`；对未知内部模块/未公开类型名/内部环境模块 fail-fast）；以 AST 校验发布声明（禁止 `@fit-internal/*`、相对引用可解析、裸模块为已声明依赖、`dist/types.d.ts` 自包含且导出六个公共类型）。CSS 相对副作用导入不要求 dist 同名文件（由消费侧打包器/`vite/client` 通配声明处理）。 |
| `internal/generators/src/index.ts` | 对包含内部主题/组合式类型导入的 `ui` 包，在生成的根入口追加 `export type * from './types'`；夹具包无此类导入，产物保持不变。 |
| `packages/ui/src/types.ts`（新增，构建生成） | 包内自包含公共类型模块：`FitThemeMode`、`FitResolvedTheme`、`FitSize`、`FitColor`、`FitVariant`、`FitTeleportProps`（JSDoc 随内部源保留）。 |
| `packages/ui/src/index.ts`（生成器再生成） | 根入口新增 `export type * from './types'`。 |
| `tests/package/declaration-consumer.ts`（新增） | 真实 tarball 独立消费夹具：Core 单独 / AI 单独 / 两包共同三场景，统一 `strict: true` + `skipLibCheck: false`，写入类型回归样例（仅夹具）、全部公开入口类型导入与 SFC 消费。 |
| `tests/package/declarations.test.ts`（新增） | 三场景 `vue-tsc --noEmit` 验收：无 TS2307、退出码 0、无 `@fit-internal` 安装、AI 单独不安装 Core。 |
| `tests/package/declaration-ast.test.ts`（新增） | AST 单元测试：依赖收集、三类引用改写、未公开类型/未支持模块/环境模块 fail-fast、公开类型模块生成幂等、校验器负向检出、真实包发布声明校验。 |
| `tests/package/consumer.ts` | 复制模板后强制写入 `strict: true` + `skipLibCheck: false`（模板位于 `tests/fixtures/consumer/template`，在 allowed_paths 外保持只读）。 |
| `tests/treeshake/real-consumer.ts` | 消费侧 `tsconfig.json` 改为 `skipLibCheck: false`（`strict: true` 已开启）。 |
| `docs/superpowers/reports/U01-report.md` | 本报告。 |

未修改：`pnpm-lock.yaml`、任何依赖版本、`packages/ui/package.json` / `packages/ai/package.json` 的 version/dependencies/exports/sideEffects（构建再生成后零 diff）、内部包（保持 `private: true`）、组件运行时/样式/模板。

## 五、API 影响

- **新增公开类型导出（仅类型，无运行时代码）**：Core 根入口 `@geniusmanyxh/fit-ui` 公开 `FitSize`、`FitColor`、`FitVariant`、`FitThemeMode`、`FitResolvedTheme`、`FitTeleportProps`；`/full` 经 `export * from './index'` 同步可见。
- **无新增子路径导出**：打包清单 exports 数量保持 Core 77 / AI 19，`./types` 未作为公开子路径暴露；`dist/types.d.ts` 仅作为包内声明相对引用目标。
- **运行时依赖不变**：Core 仍零运行时依赖（`vue` 仅 peer）；AI 仍仅 `markdown-it`、`shiki`；内部包仍为 private，未安装到消费项目。
- **兼容性**：既有合法消费代码不受影响；非法 `size/color/variant` 重新被类型系统拒绝（修复前因 `any` 退化而放行）。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/u01` 内串行执行；日志位于 `gate-logs/u01-*.log`（`*.log` 被 gitignore，未纳入提交，保留在工作树供审计）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（689 文件） | 0 | `gate-logs/u01-lint.log` |
| `pnpm format:check` | 855 文件全部符合 | 0 | `gate-logs/u01-format.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/u01-typecheck.log` |
| `pnpm test:unit` | 70 文件 / 995 用例通过（34.78s） | 0 | `gate-logs/u01-unit.log` |
| `pnpm build` | `build:ui` 35 组件 + `build:ai` 6 组件通过 | 0 | `gate-logs/u01-build.log` |
| `pnpm test:package` | 7 文件 / 57 用例通过（32.48s；含新增 3 场景消费 + 6 AST 用例） | 0 | `gate-logs/u01-package.log` |
| `pnpm test:treeshake` | 4 文件 / 29 用例通过（40.82s；与 test:package 串行） | 0 | `gate-logs/u01-treeshake.log` |
| `pnpm exec vitest run --config tests/package/vitest.config.ts tests/package/declarations.test.ts` | 修复前红：2 failed / 1 passed（exit 1）；修复后绿：3 passed（15.07s） | 1 → 0 | `gate-logs/u01-red-declarations.log`、`gate-logs/u01-green-declarations1.log` |
| `pnpm exec vitest run --config tests/package/vitest.config.ts tests/package/declaration-ast.test.ts` | 6 用例通过（7.14s） | 0 | `gate-logs/u01-declarations-all2.log` |
| `git diff --check` | 无空白错误 | 0 | — |

补充核验：

- 修复后 `packages/ui/dist` 与 `packages/ai/dist` 的 `.d.ts` 中 `@fit-internal/*` **模块说明符为 0**（AST 校验 + `grep` 模块说明符双重确认；注释中的内部包说明文字不计为依赖）。
- 打包 tarball 含 `package/dist/types.d.ts`（1048 B），不含 `package/src/`；打包清单 exports 与依赖关系与修复前一致。
- 消费项目 `node_modules/@fit-internal` 不存在；AI 单独安装场景 `node_modules/@geniusmanyxh/fit-ui` 不存在。
- 三场景消费 `vue-tsc --noEmit` 均返回 0，`@ts-expect-error` 非法 `size/color/variant` 均准确触发（否则 TS2578 导致非 0）。

## 七、浏览器验证

不适用：本任务仅修改构建管线、公开类型声明与消费测试，未改动组件运行时、模板、样式或交互；未运行 e2e / visual / a11y（由 Lead 在阶段集成统一执行）。无截图。

## 八、性能与体积

- 运行时 JS/CSS 构建逻辑未改动，产物与依赖关系不变；未新增运行时依赖。
- 发布包仅新增 `dist/types.d.ts`（1048 B，未压缩）；`src/types.ts`（1288 B）不随包发布（`files: ["dist"]`）。
- 声明改写仅发生在构建期 `.d.ts` 后处理，不进入运行时；消费侧类型检查通过包内相对声明解析，无额外包解析开销。
- 未运行 `pnpm test:perf`（非本任务范围；由 Lead 阶段集成执行）。

## 九、两轮评审发现与修复

### 第一轮：需求符合性

逐项核对任务卡与 ADR-007 §2：

- 27 个 TS2307 归零：三场景消费测试断言无 TS2307 且退出码 0；AST 校验确认发布声明无 `@fit-internal/*` 模块依赖。
- 六个公共类型从 Core 根入口导出：消费夹具从 `@geniusmanyxh/fit-ui` 导入并赋值通过。
- 负向类型断言：`@ts-expect-error` 非法 `size/color/variant` 在修复前触发 TS2578（未被拒绝），修复后准确抑制真实错误（退出码 0）。
- 内部模块引用覆盖普通类型导入、类型再导出、`import()` 类型表达式：实现与 AST 单元测试覆盖；真实构建覆盖普通导入与 `import()` 类型表达式。
- 消费测试统一 `strict: true` + `skipLibCheck: false`：新增三场景夹具、既有 tarball 消费夹具（`consumer.ts` 覆盖模板配置）、`real-consumer.ts` 全部开启。
- 发现并修复：初始声明校验把 `.d.ts` 中的 CSS 相对副作用导入（如 `./style/index.css`）当作必须存在的 dist 文件，导致 `build:ui` 失败；确认这些 CSS 导入由消费侧打包器/`vite/client` 通配声明处理，校验器对 `.css` 说明符豁免文件存在检查。

### 第二轮：工程质量

复查实际 diff 与边界行为：

- 发现 `declare module '@fit-internal/...'` 若被改写为相对路径会改变环境模块语义；改为 fail-fast 拒绝，并补充 AST 单元测试。
- 发现 `enforceDeclarations` 仅按 devDependencies 判断，未覆盖 `needsPublicTypes` 为真的场景；改为 `needsPublicTypes || hasInternalTypeDeps`。
- 发现内部类型导入扫描正则会把注释中的带引号字符串误判为导入；收紧为 `from '...'` / `import('...')` 形式（构建与生成器同步）。
- 移除校验器中已无用的 `.css` 候选路径；修复 `tests/package/consumer.ts` 的 oxlint `no-useless-fallback-in-spread` 报错。
- 复跑 `pnpm lint`、`pnpm format:check`、`pnpm typecheck`、声明测试、`pnpm test:package`、`pnpm test:treeshake` 全部通过（退出码 0）。

## 十、遗留风险

1. `tests/fixtures/consumer/template/tsconfig.json` 仍保留 `skipLibCheck: true`（位于 allowed_paths 外，未修改）；`tests/package/consumer.ts` 在复制后的消费项目中强制覆盖为 `strict: true` + `skipLibCheck: false`。若 Captain 希望模板文件本身同步，可在集成时做一行修改。
2. 夹具包 `@fit-fixtures/build-probe` 的 `dist/*/component.meta.d.ts` 仍含 `import("@fit-internal/generators").FitComponentMeta`（既有行为，非公开导出、消费侧不可达）；声明契约校验按“依赖内部 theme/composables 的发布包”启用，未影响夹具测试。真实发布包 Core/AI 的声明已全部干净。
3. AI 包当前声明无内部引用，未生成 AI 公共类型模块；若未来 AI 声明引入内部类型，构建校验会 fail-fast，需要扩展生成逻辑。
4. `PUBLIC_TYPE_NAMES` / `THEME_TYPE_NAMES` 为显式契约列表；内部主题新增公开类型时需同步更新（有意 fail-fast，避免静默漂移）。
5. `gate-logs/u01-*.log` 未提交（不在 allowed_paths 内），保留在工作树；报告已记录命令、结果与退出码。

## 十一、提交记录

| SHA | 提交 |
| --- | --- |
| `c22098b` | `fix(build): 修复发布包公开声明引用内部类型包的问题` |
| `9e307a0` | `test(package): 增加严格声明消费与 AST 依赖校验` |
| 报告提交 | `docs(superpowers): 添加 U01 交付报告`（本文件所在提交，分支 tip） |

## 十二、状态

`READY_FOR_REVIEW`
