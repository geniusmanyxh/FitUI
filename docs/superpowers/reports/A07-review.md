# A07 评审报告 — FitAiMarkdown 性能优化（Beta.3，方案 §7.3）

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-30
- 被评审分支：`fit2/a07-markdown-perf`（tip `915d51f`，代码 SHA `0bfb6a9`，基准 `7a71430`）
- 合并提交：`d4e070c`（`--no-ff` 合并入 `fit2/beta3-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审（方案 §7.3 八项 + 三类资源指标）

| 要求 | 判定 | 证据 |
| --- | --- | --- |
| 1. 分别测量纯文本、长代码块、表格及混合 Markdown 的解析和渲染成本 | ✅ | 新增 `apps/benchmark/markdown-perf.{html}` + `run-markdown-perf.mjs`（四数据集 × parse/mount/update + stream，优化前后同口径）；`gate-logs/a07-perf-before.log` / `a07-perf-after.log`；报告 §七（`stream-plain` 47→8.3ms -82.3%、`stream-mixed` 70.3→42.6ms -39.4%、`update-*` -75%～-87.5%） |
| 2. 合并同一帧内的连续流式更新 | ✅ | `scheduler.ts` `createFrameBatcher`（rAF + `setTimeout(16)` 回退；同任务同步提交保持既有测试语义，跨任务同帧合并为帧末一次；仅 pending 时调度 rAF）；`scheduler.test.ts` 9 项 + `markdown-perf.test.ts` 跨任务同帧合并/卸载取消 |
| 3. 缓存已经稳定完成的内容块 | ✅ | `cache.ts` `LruBlockCache`（条目 128 / 字符 128KiB 双上限）+ `incremental.ts` 稳定前缀复用；`run-markdown-cache.mjs` 四数据集逐步等价 `equivalent=true`（plain 解析字符 1.3%、mixed 14.8%）；`cache.test.ts` 5 项 |
| 4. 尾部增量处理，无法保证一致性时回退完整解析 | ✅ | `incremental.ts` `computeTailIndex` + 多条件回退（前缀不匹配/非追加编辑/引用定义/非安全 token map）；`incremental.test.ts` 24 项 + `incremental-fuzz.test.ts` 3 项（固定种子随机编辑与逐字符追加每步 `toEqual(parseMarkdownBlocks(content))`） |
| 5. 避免重复高亮未变化的代码块 | ✅ | `markdown.vue` 高亮缓存按 `lang + code` 键保留当前块集合、`queued` 同批去重（重复代码块只高亮一次）；`markdown-perf.test.ts` 未变化代码块不重复高亮/重复块只高亮一次 |
| 6. 高亮库继续动态加载，未包含代码块时零高亮依赖请求 | ✅ | 保持 `import('shiki')`；`run-markdown-metrics.mjs` 纯文本页 shiki 请求 0，`showCode()` 后 4 文件；首次高亮新增异步请求 640048 raw / 253844 gzip（+9B，文件数不变） |
| 7. 保留异步竞态保护、卸载清理及加载失败纯文本降级 | ✅ | `highlightSeq` + `disposed` 在 `await import('shiki')` 前后与循环内检查；`onScopeDispose` 取消批处理并 `parser.clear()`；既有 `markdown-async.test.ts`、`shiki-fallback.test.ts` 与 e2e `markdown-safety.spec.ts` 通过 |
| 8. 对每组增量输入比较最终结果与一次性完整解析结果 | ✅ | `run-markdown-cache.mjs` 四数据集每步深度等价；单测/fuzz 逐步等价（含未闭合围栏、嵌套围栏尾空行、CRLF/孤立 CR、表格、列表、行内代码、引用定义、HTML 等边界） |
| 三类资源指标分开统计（首屏 / 首次高亮 / 全部异步） | ✅ | 报告 §九：首屏 JS 168458/67077 → 173969/68828 raw/gzip（+1751B gzip，+2.6%）；首次高亮 4 文件不变（+9B gzip）；全部异步 329 JS/0 CSS 不变（+23B gzip 噪声）；`test:consumer` size-audit 通过 |
| 公开 API / 渲染 DOM / 既有基线 / 依赖不变 | ✅ | `index.ts`/`types.ts` 未改；`parseMarkdownBlocks` 输出逐字节一致；视觉基准零改动（`pnpm test:visual` 163 passed）；既有 perf 场景基线/门槛未改；`pnpm-lock.yaml` 零改动；无新依赖 |
| TDD 红→绿、两轮自检、12 节报告 | ✅ | `gate-logs/a07-tdd-red.log`（4 failed）；两轮自检修复（未闭合围栏缓存键、容器块键、孤立 `\r` 偏移、按需 rAF 调度、高亮竞态、超范围 docs 改动回退）；`docs/superpowers/reports/A07-report.md` 12 节 |

## 二、Lead 在集成分支 tip `d4e070c` 复跑证据

日志 `gate-logs/a07-lead-verify.log`（隔离 `FIT_CONSUMER_CACHE_DIR`；浏览器门禁 `FIT_TEST_PORT=5176`、`FIT_GALLERY_TEST_PORT=5476`、`FIT_ADMIN_TEST_PORT=5177`；性能门禁空闲机器运行）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm test:unit` | 141 files / 2007 tests passed | 0 |
| `pnpm test:coverage` | 98.38 / 94.23 / 98.97 / 99.56；公共工具 13/13 = 100% PASS | 0 |
| `pnpm build:ui` / `build:ai` | 通过（41 / 14 组件） | 0 |
| `pnpm test:package` | 11 files / 93 tests passed（公开示例 172） | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | types 10、styles 14、examples 4、size-audit 8 全过 | 0 |
| `pnpm docs:build`、docs `check:api`、`check:coverage` | 通过；41 组件缺页 0 差异 0；35/35 | 0 |
| 定向 e2e（chromium-* 四视口：`tests/e2e/ai` + `tests/e2e/components/a01.spec.ts`） | 88 passed | 0 |
| `pnpm test:visual`（全量 visual-chromium） | 163 passed（基准零改动） | 0 |
| 定向 a11y（`a01.spec.ts` + `ai/ai.spec.ts`） | 19 passed | 0 |
| `pnpm test:perf` | 40 passed | 0 |
| `pnpm test:perf:scenarios` | 3 passed；`ai-markdown-streaming` median 2.9ms / min 2.5ms / normalizedMin 1.19（基线未改，controlMedian 2.1ms） | 0 |

## 三、工程质量评审

- 结构清晰：`cache.ts`（LRU）、`scheduler.ts`（帧批处理，可注入调度器/时钟）、`incremental.ts`（增量解析 + 回退 + `lastStats`）职责分离；`parse.ts` 仅抽出内部共用函数，`parseMarkdownBlocks` 行为不变；`markdown.vue` 用 `shallowRef` + `watch({ flush: 'pre' })`，DOM/类名不变。
- 等价性保障充分：确定性 fuzz（固定种子）+ 逐字符追加 + 小缓存容量边界；与 markdown-it 换行规范化对齐；容器块用原始 source 键避免嵌套围栏尾空行误复用。
- 清理与竞态：`onScopeDispose` 取消批处理并清缓存；高亮 `highlightSeq`/`disposed` 多检查点；按需调度 rAF 修复既有 full-chat 计时器断言。
- 范围控制：未改公开入口/类型/既有 perf 基线/视觉基准/既有 benchmark 脚本/锁文件；超范围的 `apps/docs/ai/markdown.md` 改动已回退。

## 四、Captain 决策

1. **接受首屏 JS gzip +1751B（+2.6%）**：来自新增缓存/调度/增量模块，无新依赖，shiki 异步资源与文件数不变，size-audit 通过；换取流式 -82.3% / 混合 -39.4% / 更新 -75%～-87.5%，取舍合理。
2. **未新增 `tests/perf` 场景**：既有 `baseline-integrity` 固定 20 场景，改用 `apps/benchmark` 独立基准脚本与日志取证，符合任务卡允许的替代方式；既有 `ai-markdown-streaming` 场景显著优于基线（normalizedMin 1.19 vs 基线 1.96）。
3. **单个持续增长的大代码块/大表格尾部整块重解析（99.9% parsedChars）**：作为已知限制接受（严格等价优先），RC.1 R08 已知限制可记录；不阻塞。
4. **文档页未改**：`apps/docs/ai/markdown.md` 不在允许路径，现有描述仍与行为一致；如需补充性能说明由 R08 统一处理。

## 五、遗留与后续

1. 任务 worktree `.worktrees/a07` 与分支 `fit2/a07-markdown-perf` 在合并后清理。
2. A08（BubbleList 长会话优化）将基于本 tip 开始；A07 未改 BubbleList，无冲突。
3. 冻结基线刷新仍在 Beta.3 全部合并入 `fit2/rc-integration` 后统一执行。

## 六、结论

**ACCEPTED** — A07 方案 §7.3 八项要求与三类资源指标全部达标，等价性/兼容性/门禁证据充分，集成 tip `d4e070c` 复跑全绿（含 perf 与 perf:scenarios），合并入 `fit2/beta3-integration`。
