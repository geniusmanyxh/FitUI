# E02 评审报告 — 提高测试覆盖质量

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-27
- 被评审分支：`fit2/e02-coverage`（tip `1a70706`，脚本 `b189fd6`，测试 `f722ece`，报告 `1a70706`，基准 `961d9de`）
- 合并提交：`78146d3`（`--no-ff` 合并入 `fit2/e00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/e02` 复跑 12 项检查全部通过）

## 一、需求符合性评审

| 任务卡 E02 / ADR-008 §3 E02 要求 | 判定 | 证据 |
|---|---|---|
| Statements ≥95% | ✅ | 99.18%（基线 93.11%） |
| Lines ≥95% | ✅ | 99.84%（3898/3904，基线 93.49%） |
| Functions ≥97% | ✅ | 99.32%（1482/1492，基线 96.64%） |
| Branches ≥90% | ✅ | 95.43%（2552/2674，基线 85.97%） |
| 阈值固化到 `vitest.config.ts` | ✅ | `statements: 95 / lines: 95 / functions: 97 / branches: 90`（仅 4 行阈值 diff） |
| 公共工具独立 95% 行覆盖率检查（目标 98%） | ✅ | `scripts/coverage-tools.mjs` 解析 `coverage/lcov.info`，口径 `packages/shared/src/` 且 `LF > 0`，默认阈值 95%（目标 98%）；`test:coverage` 追加执行 + 新增 `test:coverage:tools`；`demo-protocol.ts` 76.92% → 100.00%（13/13） |
| 优先 1：demo-protocol.ts 合法消息/错误版本/错误来源/非法载荷 | ✅ | `packages/shared/src/__tests__/demo-protocol.test.ts` 20 用例 |
| 优先 2：Table 状态集合及跨页操作 | ✅ | `table-state.test.ts` +9 用例（跨页全选/取消/清空/排序保持、未知行键、命令式排序、当前行） |
| 优先 3：Form 异步校验竞态 | ✅ | `form-async.test.ts` 12 用例（旧慢校验晚到、reset/clear/卸载失效、乱序完成、规则短路） |
| 优先 4：Select 键盘、搜索和异步状态 | ✅ | `select.test.ts` +13 用例 |
| 优先 5：弹层嵌套、焦点恢复、事件监听器释放 | ✅ | `use-overlay.test.ts` 8 + `overlay-nesting.test.ts` 5 + dropdown/popover/tooltip +9 用例 |
| 优先 6：Markdown 异步高亮失败和组件卸载 | ✅ | `markdown-async.test.ts` 5 + `code-block.test.ts` +9 用例 |
| 优先 7：真实发布包声明、样式及示例消费 | ✅ | `tests/package/public-surface.test.ts` 4 用例 + 既有 `test:consumer` 35 用例 |
| 禁止扩大 exclude | ✅ | `vitest.config.ts` include/exclude 零 diff（单测逐项断言 7 项 exclude / 2 项 include） |
| 不删除/跳过/弱化既有测试 | ✅ | `git diff` 无删除的 `it(`/`test(`/`describe(` 行，无新增 `.skip/.only/.todo`；新增用例全部为追加 |

## 二、工程质量评审

- 改动范围：35 文件（`vitest.config.ts` 阈值 4 行、`scripts/coverage-tools.mjs` + `.d.mts`、`package.json` 覆盖率脚本、`tests/unit/scripts/coverage-tools.test.ts`、`tests/unit/vite-plugin/vapor-plugin.test.ts`、`tests/package/public-surface.test.ts`、`packages/*/src/**/__tests__/` 新增/追加测试与测试宿主、报告），全部在任务卡 allowed paths 内；`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/**` 源码/样式/清单、`apps/**`、`internal/**` 零 diff。
- TDD：红证据 `gate-logs/e02-red-coverage.log`（阈值提升后四项阈值全失败，exit 1）与 `gate-logs/e02-red-tools.log`（76.92% < 95%，exit 1）→ 补测后绿。
- 测试规模：单元 77 文件/1058 用例 → 84 文件/1231 用例（+7 文件/+173 用例）；包验收 89 → 93（+4）；新增跳过/删除/弱化既有测试 0。
- 两轮自评审发现并修复：覆盖率单测位于 `.gitignore` 忽略目录（`tests/unit/coverage/` → `tests/unit/scripts/`）；优先 7 新增用例（`public-surface.test.ts`）；`config-provider` 样式断言（`display: contents`）；`events.test.ts` 类型收窄；Markdown mock 形状与不安全图片协议（`mailto:`）；`activeElement` 覆盖恢复（`Reflect.deleteProperty`）与 `data-fit-theme` 清理。
- 遗留说明（接受，不阻塞）：
  1. 生成入口测试（`vapor-plugin.test.ts` 52 用例）直接导入 `packages/{ui,ai}/src/vite/plugin.ts`、`vite/index.ts`、`resolver/index.ts`、`full.ts` 生成产物；生成器模板变更需同步断言。
  2. 公共工具口径当前仅 `packages/shared/src/demo-protocol.ts`（13 行）；后续新增公共工具文件自动纳入同一口径。
  3. `test:package` 耗时 243s（新增 `public-surface.test.ts` 约 29s），仍在超时阈值内。
  4. 异步竞态用例依赖微任务/定时器时序（`vi.waitFor` + 短 `setTimeout`），低性能 CI 如抖动可放宽超时。
  5. 剩余未覆盖分支主要为防御性空值回退与 `use-floating.ts` 单行；不影响阈值。
  6. 全量 `test:e2e`/`test:visual`/`test:a11y` 未本地执行（非 E02 验收范围）；真实包消费浏览器用例随 `test:consumer` 通过。

## 三、Lead 复跑验证（.worktrees/e02，合并前）

日志：`gate-logs/e02-lead-verify.log`（2026-12-27 15:08–15:15 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:coverage` | PASS（84 文件 / 1231 用例；All files Statements 99.18% / Branches 95.43% / Functions 99.32% / Lines 99.84%；公共工具 13/13 = 100.00%） |
| `pnpm test:coverage:tools` | PASS（13/13 = 100.00%，阈值 95%） |
| `pnpm build` | PASS |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（35 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |

## 四、结论

ACCEPTED。合并提交 `78146d3`；E02 状态 ACCEPTED。下一任务 E03（性能基准制度化）从 `78146d3` 创建 worktree `.worktrees/e03` 分支 `fit2/e03-perf`。
