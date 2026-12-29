# U01 评审报告 — 修复发布包 TypeScript 声明

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-27
- 被评审分支：`fit2/u01-public-types`（tip `9c777a8`，代码+测试 `9e307a0`，基准 `9f57093`）
- 合并提交：`e2a12dc`（`--no-ff` 合并入 `fit2/u00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 复跑全绿）

## 一、需求符合性评审

| 任务卡/ADR-007 §2 要求 | 判定 | 证据 |
|---|---|---|
| 先写独立消费失败测试复现 TS2307 与非法属性未被拒绝 | ✅ | `tests/package/declarations.test.ts` 修复前红：2 failed / 1 passed；每失败场景 27 个 TS2307（26 theme + 1 composables）+ 3 个 TS2578（`gate-logs/u01-red-declarations.log`） |
| 以内部主题类型为唯一来源，构建期生成包内自包含公共声明模块 | ✅ | `generatePublicTypesModule` 以 TS AST 从 `packages/theme/src/types.ts`、`packages/composables/src/config-context.ts` 提取；生成 `packages/ui/src/types.ts`（26 行）与 `dist/types.d.ts` |
| Core 根入口公开 6 个公共类型 | ✅ | `packages/ui/src/index.ts` 追加 `export type * from './types'`；消费夹具从 `@geniusmanyxh/fit-ui` 导入并赋值通过 |
| 内部模块引用解析到包内相对声明，覆盖普通导入/类型再导出/`import()` 类型表达式 | ✅ | `rewriteInternalTypeReferences` 以 AST 定位并改写；AST 单测覆盖 5 类引用；真实构建后 `dist/**/*.d.ts` 无 `@fit-internal/*` 模块说明符 |
| 使用 TypeScript AST 检查发布声明依赖 | ✅ | `collectDeclarationDependencies` + `validatePublishedDeclarations`；禁止私有模块、相对引用可解析、裸模块为已声明依赖、`dist/types.d.ts` 自包含 |
| 内部包保持 private，运行时依赖不变 | ✅ | 未改 `pnpm-lock.yaml`、包 version/dependencies；`packages/ui/package.json` 构建后零 diff |
| 消费测试统一 `strict: true` + `skipLibCheck: false` | ✅ | 新增三场景夹具；`tests/package/consumer.ts` 复制后强制覆盖；`tests/treeshake/real-consumer.ts` 改 `skipLibCheck: false` |
| 覆盖 Core 单独 / AI 单独 / 两包共同三场景 | ✅ | `declarations.test.ts` 三用例；断言无 `@fit-internal` 安装、AI 单独无 Core |
| 类型回归样例仅存在于夹具 | ✅ | `declaration-consumer.ts` 写入 `src/regression-core.ts`；`@ts-expect-error` 非法 size/color/variant 修复后准确触发 |
| 禁止虚假环境声明/放宽类型/无说明 any/安装内部包 | ✅ | diff 无 `any`/`@ts-ignore`/ambient 声明；无内部包安装 |

## 二、工程质量评审

- 改动范围：10 文件，全部在任务卡 `allowed_paths` 内（`internal/build/src/index.ts`、`internal/generators/src/index.ts`、`packages/ui/src/{index,types}.ts`、`tests/package/*`、`tests/treeshake/real-consumer.ts`、报告）。
- 构建管线：AST 提取/改写/校验 fail-fast（未公开类型名、未支持内部模块、`declare module` 环境模块均报错）；CSS 相对副作用导入豁免文件存在检查（由消费侧打包器/`vite/client` 处理）。
- 生成器：仅对含内部类型导入的 `ui` 包追加 `export type * from './types'`；夹具包产物不变。
- 测试：新增 3 个消费场景 + 6 个 AST 单测；`test:package` 48→57 用例；无删除/跳过测试。
- 依赖：未新增依赖；`typescript` 已在 `internal/build` devDependencies。
- 遗留说明（接受，不阻塞）：
  1. `tests/fixtures/consumer/template/tsconfig.json` 仍为 `skipLibCheck: true`（模板在 allowed_paths 外）；`tests/package/consumer.ts` 在复制后的消费项目强制覆盖为 `strict: true` + `skipLibCheck: false`，实际消费验证以覆盖后配置为准。
  2. 夹具包 `@fit-fixtures/build-probe` 的 `component.meta.d.ts` 仍含 `@fit-internal/generators` 类型引用（既有行为，非公开导出）；真实发布包 Core/AI 声明已干净。
  3. `gate-logs/u01-*.log` 未提交（不在 allowed_paths），保留在 `.worktrees/u01/gate-logs/` 供审计。

## 三、Lead 复跑验证（.worktrees/integration，合并后）

日志：`gate-logs/u01-lead-verify.log`（2026-12-27 05:33–05:38 +08:00）

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `pnpm lint` | 0 | 通过 |
| `pnpm format:check` | 0 | 通过 |
| `pnpm typecheck` | 0 | 通过 |
| `pnpm build` | 0 | Core 35 + AI 6 构建通过；构建后 `git status` 干净（幂等） |
| `pnpm test:package` | 0 | 7 文件 / 57 用例通过 |
| `pnpm test:treeshake` | 0 | 4 文件 / 29 用例通过 |
| `pnpm test:unit` | 0 | 70 文件 / 995 用例通过 |

## 四、决定

- 合并入 `fit2/u00-integration`（`e2a12dc`），U01 状态置 `ACCEPTED`。
- 下一步：从集成 tip 创建 `.worktrees/u02`（`fit2/u02-style-deps`），派发 U02。
