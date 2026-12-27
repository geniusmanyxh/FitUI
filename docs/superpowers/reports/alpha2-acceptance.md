# Alpha.2 阶段验收报告 — FitUI 2.0 发布质量修复（U00–U05）

- 阶段：Alpha.2（发布质量修复）
- 分支：`fit2/u00-integration`（本地，未合并至 `dev-vite8`）
- 基准：`625a4a4`（`dev-vite8`，方案基准提交）
- 验收日期：2026-12-27
- 方案依据：`docs/superpowers/plans/fitui-2.0-upgrade-plan.md`；契约：`docs/superpowers/decisions/ADR-007-alpha2-upgrade-contracts.md`
- 结论：**通过**（Alpha.2 验收表 10 项全部达标；本地候选 `fit-ui 2.0.0-alpha.2` / `fit-ai 1.0.0-alpha.2` 产出；未推送、未发布、未部署）

## 一、任务与集成记录

| 任务 | 分支 | 最终 SHA | 合并提交 | 评审 | 结论 |
|---|---|---|---|---|---|
| U00 基线/任务管理 | `fit2/u00-integration` | `9f57093` / `46a4cce` | — | `reports/U00-report.md` | ACCEPTED |
| U01 公开声明 | `fit2/u01-public-types` | `9c777a8` | `e2a12dc` | `reports/U01-review.md` | ACCEPTED |
| U02 按需样式依赖 | `fit2/u02-style-deps` | `d745321` | `6771a9a` | `reports/U02-review.md` | ACCEPTED |
| U03 文档示例/检查脚本 | `fit2/u03-doc-examples` | `9bfa707` | `e5a463a` | `reports/U03-review.md` | ACCEPTED |
| U04 Table 状态 | `fit2/u04-table-state` | `ab0d58a` | `d6439e0` | `reports/U04-review.md` | ACCEPTED |
| U05 真实消费验收 | `fit2/u05-consumer` | `75e8887` | `8cbfeb2` | `reports/U05-review.md` | ACCEPTED |
| 评审落档 | — | `409ca25` / `ab4a356` / `776e111` / `1db1734` / `ebd3476` | — | — | — |
| 本地候选版本 | — | `7cb112c` | — | — | — |

集成 tip：`7cb112c`（`chore(release): 本地候选版本 fit-ui 2.0.0-alpha.2 / fit-ai 1.0.0-alpha.2`）。

## 二、Alpha.2 验收表

| 验收项 | 目标 | 结果 | 证据 |
|---|---:|---|---|
| TypeScript 私有模块解析错误 | 0 | ✅ 0 | U01：三场景（Core 单独 / AI 单独 / 两包共同）真实 tarball 消费 `strict + skipLibCheck:false` `vue-tsc --noEmit` 退出码 0；发布 `.d.ts` 无 `@fit-internal/*` 说明符；U05 `tests/consumer/types.test.ts` 真实 Node 探针确认私有模块不可解析 |
| 已有 41 组组件按需样式正确 | 100% | ✅ 41/41 | U02：`style-consumption.test.ts` 41 组真实 Vite 构建仅加载自身+依赖样式、主题 1 次；`style-browser.test.ts` 明暗计算样式（Button 36px、Table 选择框/空态/加载态、Chat 消息区/输入区/提示词/Markdown）；U05 `styles.test.ts` 41 组 `style.css`/依赖图/tarball 导出 |
| 已有 105 个示例独立构建通过 | 100% | ✅ 105/105 | U03/U05 `examples.test.ts`：自动发现 105 示例（UI 90 + AI 15，不设上限），独立消费项目 Vite 多入口生产构建 105 入口产物齐全 |
| 示例严格类型检查通过 | 100% | ✅ 105/105 | 同上：`vue-tsc --noEmit`（`strict` + `skipLibCheck:false` + `noUncheckedIndexedAccess`）退出码 0 |
| Table 已知状态回归 | 全部通过 | ✅ | U04：23 条状态单测（T01–T04）+ 2 条 e2e；`test:unit` 1018 用例；Chromium `table-pagination` 3/3 |
| 文档 API 差异 | 0 | ✅ 0 | `check:api`：35 组件，缺页 0，差异 0 |
| 文档缺页 | 0 | ✅ 0 | `check:coverage`：35 目录 covered 35 / pending 0 / missing 0 |
| 原有单元测试及新增回归 | 全部通过 | ✅ | `test:unit` 71 文件 / 1018 用例；`test:package` 89；`test:treeshake` 37；`test:consumer` 35；均退出码 0 |
| 新增跳过测试 | 0 | ✅ 0 | 新增测试无 `.skip/.todo/.only`；既有 `q04-mobile.spec.ts` 条件 skip 不计新增 |
| 未授权依赖升级 | 0 | ✅ 0 | `pnpm-lock.yaml` / `pnpm-workspace.yaml` / 两包 `package.json` 依赖零 diff；根 `package.json` 仅新增 5 个 scripts |

## 三、门禁与验证证据

### 3.1 各任务 Lead 复跑（`.worktrees/integration`，合并后）

| 任务 | 日志 | 结果 |
|---|---|---|
| U01 | `gate-logs/u01-lead-verify.log` | lint/format/typecheck/build/package 57/treeshake 29/unit 995 全 PASS |
| U02 | `gate-logs/u02-lead-verify.log` | lint/format/typecheck/build/package 63/treeshake 37/unit 995/docs:build/playground:build 全 PASS |
| U03 | `gate-logs/u03-lead-verify.log` | lint/format/typecheck/build/package 88/treeshake 37/unit 995/docs:build/playground:build/check:api/check:coverage 全 PASS |
| U04 | `gate-logs/u04-lead-verify.log` | lint/format/typecheck/build/package 88/treeshake 37/unit 1018/coverage 93.11-85.97-96.64-93.49/check:api/table-pagination 3 passed 全 PASS |
| U05 | `gate-logs/u05-lead-verify.log` | `verify:release --steps` 非 e2e 16 步：15 PASS + `test:perf` FAIL（环境噪声，见 3.3）；`table-pagination` 3 passed |

### 3.2 最终候选版本验证（`7cb112c` 后）

- `pnpm lint`、`pnpm format:check`、`pnpm typecheck`、`pnpm build`、`pnpm docs:build` 全部退出码 0；构建后 `git status` 干净（幂等）。
- 版本：`@geniusmanyxh/fit-ui@2.0.0-alpha.2`、`@geniusmanyxh/fit-ai@1.0.0-alpha.2`（`changeset version`，pre 模式 alpha；Changeset 已消费入 `.changeset/pre/`；`apps/docs/changelog/index.md` 新增 alpha.2 本地候选说明）。
- 未执行 `npm publish`、`git tag`、`git push`、任何部署。

### 3.3 未执行 / 环境限制（如实记录）

1. **全量 `test:e2e`（12 项目）、`test:visual`、`test:a11y` 未执行**：本机仅安装 Playwright `chromium-1260` / `chromium_headless_shell-1260` / `ffmpeg-1013`，未安装 firefox/webkit；全量 e2e 约 1.8h。与方案「本次规划没有重新运行完整浏览器矩阵，历史结果仅作为后续回归对照」一致；历史 I06 结果（2772 e2e / 59 visual / 294 a11y）仅作对照。已执行 Chromium `table-pagination` 3/3 与消费侧真实浏览器交互/样式验证（`tests/consumer/browser.test.ts`、`style-browser.test.ts`）。
2. **`test:perf` 环境噪声**：基线 `tests/perf/baseline.json` 来自 AMD Ryzen AI 9 365 / node v24.12.0，本机 Intel i9-14900HX / node v24.11.1。U05 线程低负载独立运行 8 场景全部低于基线（11.3/7.6/3.4/49.3/54.6/35.3/35.2/2.8ms）；Lead 在集成机高负载（CPU ~54%，MsMpEng/msedgewebview2/vmmemWSL/Docker 等）下运行 8 场景全部超阈值（含 6 个未改动组件），独立复跑同样超阈值（`gate-logs/u05-lead-perf-rerun.log`）。判定为环境/基线不一致噪声，非代码回归；未修改 baseline。
3. **`verify:release` 默认全量未跑完**：因上述两项，默认全量（含 e2e/visual/a11y）未执行；已用 `--steps=` 执行全部 16 个非 e2e 步骤（线程低负载运行 16/16 PASS，Lead 复跑 15/16 PASS + perf 环境噪声）。

## 四、实际解决的问题

1. **公开声明私有依赖**：27 个 TS2307 归零；Core 根入口公开 6 个公共类型；AST 改写/校验发布声明；消费测试统一 `strict + skipLibCheck:false`。
2. **按需样式契约**：构建期组件样式依赖图；子路径自动加载主题+自身+依赖样式（Table→Checkbox/Empty/Loading；Dialog/Drawer→Button；Input→Icon；Chat→BubbleList/Bubble/Sender/Prompts/Markdown）；根入口纯 JS、`/style`、`/full`、`/theme`、异步导入语义保持；文档同步。
3. **文档示例可复制**：105 示例构建期转换为公开子路径/公开类型入口；DemoFrame 展示与复制共用；`check-coverage.mjs` 路径修复；FitProgress `ariaLabel` 文档；README 1.x 位置指向 `7959d1f`。
4. **FitTable 状态**：当前行/选中集合按稳定行键管理；同主键刷新保持高亮/选中并静默更新引用；重复选中幂等；跨页选择保留；当前页全选合并/取消仅影响当前页；禁用行不可新增；浅响应式数据契约文档化。
5. **真实消费验收体系**：仓库外独立消费夹具（剥离 `NODE_PATH`/`VITEST*`、缓存键含工具版本、失败清理）；`test:consumer:types/styles/examples`、`test:consumer`、`verify:release`；真实 tarball 浏览器交互与体积审计。

## 五、剩余风险与下一阶段建议

- **全量浏览器矩阵**：Alpha.3 E01 需在 CI 安装冻结版本 Playwright 浏览器（chromium/firefox/webkit）并恢复全量 e2e/visual/a11y；本地验收以 Chromium 定向 + 消费侧浏览器验证为证据。
- **性能基线环境**：Alpha.3 E03 需统一固定设备/浏览器/数据规模口径，补充 M1–M3 与新增场景基准；当前 baseline 来自不同硬件，跨机比较仅作参考。
- **`verify:release` 失败即停**：可用 `--steps=` 分步；CI 中建议按阶段拆分并保留报告/trace。
- **Changesets baseBranch**：`.changeset/config.json` 的 `baseBranch` 仍为 `fit2/integration`（本地不存在），Alpha.3 E01 需统一改为 `dev-vite8`。
- **后续阶段**：Alpha.3（E01 CI、E02 覆盖率、E03 性能制度化、E04 国际化、E05 设计系统）按方案另行建卡推进；Beta/RC/Stable 同理。
- **交付边界**：全部工作停留本地 `fit2/u00-integration`；`dev-vite8` 未改动；未推送远程、未发布 npm、未打正式 tag、未部署。

## 六、本地候选产物

- `@geniusmanyxh/fit-ui@2.0.0-alpha.2`（`packages/ui/package.json`）
- `@geniusmanyxh/fit-ai@1.0.0-alpha.2`（`packages/ai/package.json`）
- Changeset：`.changeset/pre/alpha-2-consumer-acceptance.md`（已消费）
- 说明：`apps/docs/changelog/index.md` 已新增「2.0.0-alpha.2（本地候选，未发布 npm）」。
