# R03 评审报告 — 公开包声明与 exports 审计

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-31
- 被评审分支：`fit2/r03-package-audit`（tip `bc50adf`，基准 `80d772f`）
- 合并提交：`06263fd`（`--no-ff` 合并入 `fit2/rc-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审

| 任务卡 R03 要求 | 判定 | 证据 |
| --- | --- | --- |
| 新增机器审计测试并纳入 `test:package`，审计两包 `package.json` 声明字段、`dependencies` 为空或仅公开包、无 `workspace:`/`@fit-internal/*` | ✅ | `tests/package/package-audit.ts`（748 行纯函数 + tar 解析）与 `tests/package/package-audit.test.ts`（732 行 / 14 测试）；`pnpm test:package` 12 文件 / 107 测试通过（原 93 + 新增 14）；声明审计表见报告 §5.1（name/version/type/license/repository/files/sideEffects/exports/publishConfig/dependencies/peerDependencies/peerDependenciesMeta/devDependencies） |
| 源码 `exports` 每个子路径文件真实存在；`publishConfig.exports` 每个子路径（types/import/css）在 tarball 中存在；组件子路径与 `manifest.json` 一一对应；`./package.json` 元数据正确 | ✅ | 审计用 `statSync().isFile()` 校验源码目标；ui 41 组件 / 89 子路径 / 134 目标，ai 14 组件 / 35 子路径 / 53 目标，与 manifest 一一对应（无缺失、无多余）；条件对象严格要求 `types`→`import` 顺序且仅含两者；`./package.json` 精确目标放行并在测试中单独断言 |
| tarball 洁净：仅 `package.json` + `LICENSE` + `dist`，无源码/测试/示例/`node_modules`/绝对路径 sourcemap；style/theme 齐全；dist 无实际 `@fit-internal/` 与 `workspace:` | ✅ | ui 244,724 B / 368 文件，ai 69,080 B / 130 文件；非 dist 条目仅 `package/package.json` 与 `package/LICENSE`；`.vue`/非声明 `.ts`/sourcemap/`node_modules` 均 0；`@fit-internal/` 仅注释提及（ui 59 处/56 文件、ai 18 处/16 文件），`stripComments` 后实际引用 0；`workspace:` 0 |
| 两包 `exports` 对公共入口（`.`、`./full`、`./resolver`、`./vite`、`./style`、`./theme`）形状一致 | ✅ | 报告 §5.2 公共入口表；测试 `两个包公共入口（.、full、resolver、vite、style、theme）形状一致` |
| 若发现真实声明缺陷则修复 `packages/*/package.json`；否则不改 | ✅ | 审计结论：未发现真实缺陷，未修改 `packages/ui/package.json` / `packages/ai/package.json`（合并 diff 零修改既有文件，仅新增 2 个测试文件 + 报告 + 20 个日志） |
| 12 节报告含包声明审计表、exports 对照表、tarball 统计 | ✅ | `docs/superpowers/reports/R03-report.md`（12 节，§5.1–§5.3 表完整，含 ui/ai 组件目录清单与统计） |
| TDD 红→绿、两轮评审、仅允许路径 | ✅ | 红证据 `gate-logs/r03-red-package-audit.log`（`Cannot find module './package-audit'`，exit 1）与首版 3 failed 修正记录；两轮自审发现 9 项均修复（R1×4：`./package.json` 误判、JSON 产物漏扫、条件顺序未约束、目录可满足目标；R2×5：断言公式重构、夹具清理、导出面收窄、契约复核、串行/环境复核）；无既有文件被修改或削弱 |
| 变异负向用例验证每条规则可真实检出缺陷 | ✅ | 5 项变异用例覆盖 `stripComments`、缺/多子路径与 manifest 不一致、sideEffects/依赖协议/元数据/入口形状、tarball 缺目标/源码/绝对路径 sourcemap/`node_modules`/缺 theme.css、dist 私有引用/`workspace:`/manifest 残留 |

## 二、Lead 在集成分支 tip `06263fd` 复跑证据

日志：`gate-logs/r03-lead-verify.log`（18 步全绿，独立消费缓存 `FIT_CONSUMER_CACHE_DIR=.../fitui-lead-cache-r03`）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` | 通过 | 0 |
| `pnpm format:check` | 通过 | 0 |
| `pnpm typecheck` | 通过 | 0 |
| `pnpm check:api-freeze` | 基线一致，差异 0 条（ai 15/37/35/19；ui 55/179/89/80） | 0 |
| `pnpm test:unit` | 148 files / 2119 tests passed | 0 |
| `pnpm test:coverage` | 98.37 / 94.25 / 98.98 / 99.57；公共工具 13/13 PASS | 0 |
| `pnpm build:ui` / `build:ai` | 通过（41 / 14 组件） | 0 |
| `pnpm probe:build` / `playground:build` / `admin-example:build` / `ai-workspace-example:build` | 通过 | 0 |
| `pnpm test:package` | 12 files / 107 tests passed（含 R03 新增 14 项） | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | 通过（浏览器用例直接通过）：types 11、styles 14、examples 4、size-audit 8 | 0 |
| `pnpm docs:build` | 通过 | 0 |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 |
| `pnpm --filter @fit-apps/docs check:coverage` | covered 35 / pending 0 / missing 0 | 0 |

## 三、Captain 决策（对 R03 线程提出事项的裁决）

1. **本机 Playwright revision 错配（环境事件，非仓库缺陷）**：核查确认设备 `ms-playwright` 目录当时只有 chromium-1228 / chromium_headless_shell-1228 / firefox-1586（被同设备其他项目改动），而冻结 `@playwright/test@1.66.1` 期望 chromium 1260 / firefox 1589 / webkit 2413；`tests/package/browser-harness.ts` 的 `findChromiumExecutable()` 按 revision 降序回退到完整 chromium-1228，其 `/favicon.ico` 请求触发既有 `session.errors === []` 断言。**裁决：在环境层解决，不改测试基础设施代码**——Lead 执行 `pnpm --filter @fit-internal/testing exec playwright install chromium firefox webkit`，已安装 chromium-1260、chromium_headless_shell-1260、firefox-1589、webkit-2413；`findChromiumExecutable()` 现按最高 revision 选中 1260，`test:consumer` 在合并 tip 直接通过（上表）。R07 可直接使用已安装的 Firefox/WebKit。
2. **dist 注释中的 `@fit-internal/` 文案与 packed `devDependencies` 内部包名**：**不新开清理任务**——均为非运行时残留（注释说明 + dev-only 元数据，packed 后重写为 `0.0.0`，消费侧忽略）；冻结工具链且 RC.1 不发布。审计保持「去注释后实际引用零容忍、`workspace:` 零容忍」；作为已知残余写入 R08 已知限制说明。
3. **未跑浏览器 e2e/visual/a11y/perf**：接受（任务卡明确不需要；不改 UI/构建产物结构）。既有 `test:consumer` 内浏览器用例已覆盖真实 tarball 消费。

## 四、遗留与后续

1. 审计常量显式锁定 41/14 组件与 89/35 子路径（符合 RC.1 冻结基线）；后续阶段新增组件时需同步审计常量、manifest、冻结基线与计数断言。
2. `ai` 源码可选 peer `workspace:^` 依赖 pnpm pack 重写为 `^<fit-ui 版本>`；审计在 tarball 层断言精确等于当前 fit-ui 版本，R09 升版本后自动跟随。
3. 设备浏览器环境需保持与冻结 Playwright 1.66.1 匹配的 revision；若再次被其他项目改动，执行 `pnpm --filter @fit-internal/testing exec playwright install chromium firefox webkit` 恢复（已记入 NOTES.md）。
4. 任务 worktree `.worktrees/r03` 与分支 `fit2/r03-package-audit` 在合并后清理；FITU-34 归档。

## 五、结论

**ACCEPTED** — R03 交付物完整（14 项审计/变异测试、12 节报告、包声明审计表与 tarball 统计），两包声明与 exports 无真实缺陷，合并 tip `06263fd` 18 步 Lead 复跑全绿（含 `test:package` 107、`test:treeshake` 37、`test:consumer` 11+14+4+8），合并入 `fit2/rc-integration`。
