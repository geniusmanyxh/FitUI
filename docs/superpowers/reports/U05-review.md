# U05 评审报告 — 建立真实发布包消费验收体系

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-27
- 被评审分支：`fit2/u05-consumer`（tip `75e8887`，代码 `a231c07`，基准 `1db1734`）
- 合并提交：`8cbfeb2`（`--no-ff` 合并入 `fit2/u00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 复跑 15/16 非 e2e 步骤通过 + 定向 e2e 3/3；`test:perf` 在集成机高负载下失败，判定为环境噪声，见第三节）

## 一、需求符合性评审

| 任务卡/ADR-007 §5 要求 | 判定 | 证据 |
|---|---|---|
| 测试架构：构建 → `pnpm pack` 真实 tarball → 独立消费安装 → 类型检查 → 生产构建 → 浏览器渲染 → 样式/交互/体积检查 | ✅ | `tests/consumer/{types,styles,browser,fixture}.test.ts` + 共享 `consumer-fixture.ts` / `browser-harness.ts`；复用 `tests/package`、`tests/treeshake` |
| 新增根命令 `test:consumer:types` / `styles` / `examples` / `test:consumer` / `verify:release` | ✅ | `package.json` 仅新增 5 个 scripts；`scripts/verify-release.mjs` 串行 19 步（支持 `--steps=`） |
| 独立消费项目脱离 monorepo 模块解析环境 | ✅ | 消费项目迁至 `os.tmpdir()/fitui-consumer-cache`（仓库外）；`consumerEnv` 剥离 `NODE_PATH`/`VITEST*`；`types.test.ts` 真实 Node 子进程探针确认 `@fit-internal/theme`、`@fit-internal/composables` 不可解析；tsconfig 无 `extends`/`paths` |
| 缓存键含 tarball、消费清单、工具版本；安装失败清理不完整缓存 | ✅ | `computeConsumerDigest`（tarball + 清单 + 静态文件 + node/pnpm/typescript/vue-tsc/vite/plugin-vue/vue/@types/node）；`ensureConsumerFixture` 安装前/失败后清理 `node_modules`/锁文件/marker；`fixture.test.ts` 覆盖 |
| 复用既有基础设施、既有断言不削弱 | ✅ | 四个消费夹具统一走 `ensureConsumerFixture`；`style-browser` 改用共享 `browser-harness`；`test:package` 88→89、`test:treeshake` 37 保持 |
| Alpha.2 最终验收表逐项证据 | ✅ | 报告 §六「Alpha.2 最终验收对照」10 项逐条证据；Lead 复跑见第三节 |
| 本地候选 Changeset（Core 2.0.0-alpha.2 / AI 1.0.0-alpha.2，独立版本线） | ✅ | `.changeset/alpha-2-consumer-acceptance.md`（两包 patch，pre 模式 alpha 下产出 alpha.2）；线程在临时仓库模拟 `changeset version` 验证；实际版本变更由 Lead 执行（见阶段验收） |

## 二、工程质量评审

- 改动范围：17 文件，全部在任务卡 `allowed_paths` 内（`tests/consumer/*`、`tests/package/*`、`tests/treeshake/*`、`scripts/verify-release.mjs`、`package.json` 仅 scripts、`.changeset/alpha-2-consumer-acceptance.md`、报告）。
- 未改 `pnpm-lock.yaml`、`pnpm-workspace.yaml`、两包 `package.json`、组件源码/样式/示例、`tests/perf/baseline.json`、既有断言。
- 测试：新增 `tests/consumer` 4 文件（types 3 + styles 4 + browser 2 + fixture 6）；`test:consumer` 35 用例（含 size-audit 8）；新增跳过测试 0；未授权依赖升级 0。
- 两轮自评审发现并修复：消费夹具隔离（仓库外 + 剥离 `NODE_PATH`）、缓存键/失败清理、根命令与 `verify:release` 接线、浏览器交互验收、41 组样式产物检查、示例隔离断言、AI 悬停计算样式脆弱点、示例入口清单递归、类型计数、lint/format、夹具去重、排序类型收窄。
- 遗留说明（接受，不阻塞）：
  1. 默认全量 `verify:release` 含 `test:e2e`（12 项目）、`test:visual`、`test:a11y`；本机未安装 firefox/webkit，且全量 e2e 约 1.8h，本次未执行（与方案「本次规划没有重新运行完整浏览器矩阵，历史结果仅作对照」一致）；已执行全部非 e2e 步骤 + Chromium `table-pagination` 3/3。
  2. 性能基线环境不一致（基线来自 AMD Ryzen AI 9 365 / node v24.12.0，本机 Intel i9-14900HX / node v24.11.1）；低负载时 8 场景全部低于基线，高负载时全部超阈值（含 6 个未改动组件），判定为环境噪声，未修改 baseline。
  3. `verify:release` 失败即停（与 `verify.mjs` 一致），可用 `--steps=` 分步定位。
  4. 消费缓存默认位于 `os.tmpdir()/fitui-consumer-cache`，首次运行需 registry 安装依赖（`--prefer-offline`）。

## 三、Lead 复跑验证（.worktrees/integration，合并后）

日志：`gate-logs/u05-lead-verify.log`、`gate-logs/u05-lead-perf-rerun.log`（2026-12-27 12:21–12:35 +08:00）

`pnpm verify:release -- --steps="lint,format:check,typecheck,test:unit,test:coverage,build:ui,build:ai,test:package,test:treeshake,test:consumer,probe:build,playground:build,docs:build,docs:check:api,docs:check:coverage,test:perf"`：

| 步骤 | 结果 |
|---|---|
| lint / format:check / typecheck | PASS |
| test:unit（71 文件 / 1018 用例） | PASS |
| test:coverage（93.11% / 85.97% / 96.64% / 93.49%） | PASS |
| build:ui / build:ai | PASS（构建后 `git status` 干净） |
| test:package（10 文件 / 89 用例） | PASS |
| test:treeshake（6 文件 / 37 用例） | PASS |
| test:consumer（types 9 / styles 14 / examples 4 / size-audit 8） | PASS |
| probe:build / playground:build / docs:build | PASS |
| docs:check:api（35 组件，缺页 0，差异 0） | PASS |
| docs:check:coverage（35 covered / 0 pending / 0 missing） | PASS |
| test:perf | **FAIL（环境噪声）**：8 场景全部超基线 15%–101%（含 6 个未改动组件）；CPU 负载约 54%（MsMpEng/msedgewebview2/vmmemWSL/Docker 等）；独立复跑 `gate-logs/u05-lead-perf-rerun.log` 同样全部超阈值。线程低负载独立运行 `gate-logs/u05-perf.log` 8 场景全部低于基线（11.3/7.6/3.4/49.3/54.6/35.3/35.2/2.8ms）。未修改 baseline。 |

定向 e2e：`FIT_TEST_PORT=5385 FIT_GALLERY_TEST_PORT=5395 ... --project=chromium-desktop-1440 table-pagination` → **3 passed**（22.3s）。

## 四、决定

- 合并入 `fit2/u00-integration`（`8cbfeb2`），U05 状态置 `ACCEPTED`。
- 进入 Alpha.2 阶段验收：执行 `pnpm exec changeset version` 产出本地候选 `2.0.0-alpha.2` / `1.0.0-alpha.2`，输出阶段总结报告。
