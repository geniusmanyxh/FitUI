# A07 交付报告 — FitAiMarkdown 性能优化（Beta.3）

## 一、任务信息与状态

| 项目 | 内容 |
| --- | --- |
| 任务 ID | A07（Beta.3，P1，方案 §7.3 / ADR-012 §4 A07） |
| 分支 | `fit2/a07-markdown-perf` |
| worktree | `.worktrees/a07`（`F:/CodeSpace/FitUI/.worktrees/a07`） |
| base SHA | `7a714303cc66f0e4bde295be5d6118a5053ac974`（`fit2/beta3-integration` tip，含 A06 评审通过） |
| 最终代码 SHA | `0bfb6a98c06a3e826474f47b5041df688e2e0202`（实现提交；测试提交 `d5580e8…`、基准脚本提交 `e3f72f5…`、报告与 gate-logs 提交紧随其后，最终 HEAD 以 `git log -1` 为准） |
| 状态 | **READY_FOR_REVIEW** |

**原始问题与复现**：`FitAiMarkdown` 在 `content` 每次变化时由 `computed(() => parseMarkdownBlocks(content))`
重新解析全文，流式追加时每来一个分片都完整执行 markdown-it 解析并重建块数组；高亮 watcher 每次块数组变化都会
重新扫描全部代码块，同一内容中重复的相同代码块会入队两次；同一帧内跨任务到达的多次更新没有合并，每次更新各提交
一次。优化前在 base 源码（仅新增基准页与 runner，尚未修改 `markdown.vue` / `parse.ts`）上运行
`node apps/benchmark/run-markdown-perf.mjs --label before`，得到 64 字符分片流式总耗时
`stream-plain` 中位数 47ms、`stream-mixed` 70.3ms，尾部追加更新 `update-code` 1.2ms、`update-table` 0.8ms、
`update-mixed` 0.6ms（证据 `gate-logs/a07-perf-before.log`、`apps/benchmark/results/markdown-perf-before.json`）。

**根因**：缺少可复用的块级缓存与尾部增量解析，全文解析成本随文档长度线性增长；缺少同帧调度层，
高频跨任务更新逐次提交；高亮入队未去重，且缓存只依赖当前 `highlighted` 映射的键存在性，块移除后即剪枝。
本次按任务卡 8 项要求 + 三类资源指标完成优化，公开 API 与既有渲染 DOM/类名保持不变。

## 二、交付清单与修改范围

新增实现模块（`packages/ai/src/markdown/`，均不改变公开入口）：

| 文件 | 作用 |
| --- | --- |
| `cache.ts` | `LruBlockCache`：按条目数（默认 128）与键总字符数（默认 128KiB）双上限 LRU 淘汰，`get/set/size/chars/clear` |
| `scheduler.ts` | `FrameScheduler` 抽象、`createDefaultScheduler`（rAF + `setTimeout(16)` 回退、`setTimeout(0)` 任务标记）、`createFrameBatcher`（同帧跨任务合并为帧末一次提交，可注入调度器/时钟，`dispose` 清理） |
| `incremental.ts` | `IncrementalMarkdownParser`：稳定完成块缓存 + 尾部增量解析 + 多条件回退完整解析，暴露 `lastStats` 统计（模式/回退原因/解析字符数/复用与渲染块数），`clear()` 释放状态与缓存 |

修改实现与测试：

- `packages/ai/src/markdown/parse.ts`：抽出内部共用的 `markdownEngine`、`groupTopLevelTokens`、
  `renderTopLevelBlock`；`parseMarkdownBlocks` 行为与输出不变，公开入口 `index.ts`/`types.ts` 未改。
- `packages/ai/src/markdown/markdown.vue`：接入 `IncrementalMarkdownParser` + `shallowRef` 块数组 +
  `createFrameBatcher`（`watch(..., { flush: 'pre' })`）；高亮 watcher 保留竞态序号/卸载保护，新增同批次
  `queued` 去重与循环内/异步后保护；`onScopeDispose` 取消批处理并清空解析缓存；模板、类名、DOM 结构不变。
- 新增测试（5 个文件，49 个用例）：`__tests__/cache.test.ts`（5）、`scheduler.test.ts`（9）、
  `incremental.test.ts`（24）、`incremental-fuzz.test.ts`（3）、`markdown-perf.test.ts`（8）。

新增基准页面与脚本（`apps/benchmark/`，未改动任何既有基准脚本）：

- `markdown-perf.html`、`src/markdown-perf-entry.ts`、`src/markdown-perf-data.ts`、
  `src/markdown-perf-state.ts`、`src/components/markdown-perf-view.vue`、`run-markdown-perf.mjs`：
  纯文本/长代码/表格/混合四数据集 × parse/mount/update + stream 场景，优化前后同口径。
- `markdown-cache.html`、`src/markdown-cache-entry.ts`、`run-markdown-cache.mjs`：
  64 字符分片流式统计增量/完整步数、解析字符数、复用/渲染块数并逐步与完整解析做深度等价校验。
- `markdown-metrics/index.html`、`src/main.ts`、`src/app.vue`、`run-markdown-metrics.mjs`：
  Vite 生产构建（minify）后 Chromium 网络抓包，分别统计首屏 JS、首次高亮新增异步请求、全部异步资源
  三类指标（raw + gzip），并检查纯文本页 shiki 请求数。

证据与文档：`gate-logs/a07-*.log`（TDD 红灯、前后基准、缓存统计、三类指标、全部门禁日志）；
本报告 `docs/superpowers/reports/A07-report.md`。**未改动**：`packages/ai/src/markdown/index.ts`、
`types.ts`、`tests/perf/scenarios-baseline.json`、既有 perf 场景与阈值、既有 `apps/benchmark` 脚本、
视觉基准、`pnpm-lock.yaml`、`TASKS.md`。`apps/docs/ai/markdown.md` 不在任务卡允许路径内，未改动
（既有文档描述"按顶层块增量渲染/竞态保护/无代码块不加载 shiki"与当前行为仍一致）。

## 三、公开 API 与兼容性影响

- **公开 API 无变更**：未修改 `FitAiMarkdownProps`、`types.ts`、`index.ts`，未新增 props/slots/events，
  未新增依赖（shiki 版本保持冻结）。`parse.ts` 新增的 `markdownEngine`、`groupTopLevelTokens`、
  `renderTopLevelBlock` 仅在包内被 `incremental.ts` 引用，不从公开入口导出；`test:treeshake` 6 文件
  37 用例通过、`test:consumer` 类型/样式/示例/体积审计全部通过。
- **行为兼容**：`parseMarkdownBlocks` 输出与之前逐字节一致；渲染 DOM 结构、类名、明暗主题样式不变，
  视觉基准 `a01` 2 用例通过且基准文件零改动；`ai-markdown-streaming` 既有性能场景通过、基线未改。
- **调度语义**：同一任务内（如既有测试与基准的 `await nextTick()` 循环）更新仍同步提交，不改变同步观测
  语义；跨任务但落在同一 16ms 帧窗口内的连续更新合并为帧末 rAF 一次提交，最终 DOM 与逐次提交等价。
- **高亮缓存**：按 `lang + code` 键保留当前块集合的高亮结果，未变化代码块不重复高亮；同一内容中重复的
  相同代码块只入队/高亮一次；代码块移除后仍按既有策略剪枝（重新加入时会再次高亮）。

## 四、关键实现决策

1. **解析缓存键按块类型区分**：代码块用语义键 `code\0lang\0code`（`code` 取 token 内容去尾换行，
   未闭合围栏随换行追加也能区分）；段落/标题/表格/分隔线等叶子块用 `html\0type\0cacheKeyOf(source)`
   （仅去掉末尾换行）；列表、引用、容器类块使用原始 `source` 作为键，因为容器内嵌套围栏的尾部空行会
   改变 HTML 输出。含引用定义或出现非安全 token map 时直接回退完整解析并绕过缓存。
2. **尾部边界安全**：`computeTailIndex` 从最后一个块向前收拢相邻块（`cur.startLine <= prev.endLine`）
   与可合并块（列表项、缩进代码块），尾部块始终单独解析，稳定前缀只有在 `content.startsWith(prefixText)`
   且确实变长时才复用；前缀不匹配、非追加编辑、引用定义变化均回退完整解析，结果与完整解析等价。
3. **换行归一化与 markdown-it 对齐**：行偏移与换行统计把 `\r\n`、孤立 `\r`、`\n` 各计一次换行，
   覆盖 CRLF 与混合换行文档，保证行号边界与完整解析一致。
4. **帧批处理采用前导立即 + 尾随合并**：帧窗口外首个更新立即提交；同任务内（任务标记宏任务未触发）后续
   更新立即提交并取消挂起 rAF；跨任务同帧后续更新仅置 pending，帧末 rAF 统一应用一次。只有存在 pending
   时才调度 rAF，避免空挂计时器（修复了既有 full-chat 测试对计时器数量的断言）。
5. **高亮异步保护与去重**：保留 `highlightSeq` + `disposed` 双保护，并在 `await import('shiki')` 前后
   及 `pending` 循环内重复检查；同一渲染批次内用 `queued` Set 去重；`onScopeDispose` 同时取消批处理帧/
   任务回调并 `parser.clear()`，卸载后不再写入状态。
6. **统计可观测**：`IncrementalMarkdownParser.lastStats` 记录 `mode`（full/incremental/cached）、
   `fallback` 原因、`parsedChars/totalChars`、`reusedBlocks/renderedBlocks`，供基准与测试直接取证。
7. **基准不改既有体系**：`tests/perf` 既有 20 场景完整性断言依赖固定基线结构，因此不新增 perf 场景，
   改用任务卡允许的 `apps/benchmark` 独立基准页与 runner 记录优化前后真实数字。

## 五、需求逐项对照（8 项 + 三类资源指标）

| # | 要求 | 实现 | 测试/证据 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | 测量纯文本、长代码块、表格、混合 Markdown 的解析与渲染成本（优化前后真实数字） | `markdown-perf-*` 四数据集 × parse/mount/update + stream 两场景，同 runner 同机测量 | `gate-logs/a07-perf-before.log` / `a07-perf-after.log`、`results/markdown-perf-{before,after}.json` | 完成，见第七节 |
| 2 | 合并同一帧内连续流式更新（批处理可测试、可清理） | `createFrameBatcher` + `markdown.vue` watch | `scheduler.test.ts` 9 用例（窗口外立即、同帧跨任务合并、同任务同步、pending 后立即、重复帧回调、dispose 取消、无 rAF 回退）、`markdown-perf.test.ts` 同任务同步/跨任务同帧合并/卸载清理 3 用例 | 通过 |
| 3 | 稳定完成块缓存（未变化块不重解析/不重建） | `LruBlockCache` + `IncrementalMarkdownParser` 块缓存与对象复用 | `cache.test.ts` 5 用例（LRU 条目/字符上限、覆盖、clear）；`incremental.test.ts` 非追加编辑复用块对象、cached 零解析、缓存淘汰仍等价；`markdown-perf.test.ts` DOM 节点保留；`run-markdown-cache` 统计 | 通过，plain 复用 25988 块、mixed 17931 块 |
| 4 | 尾部增量处理，无法保证一致性时回退完整解析 | `computeTailIndex` + 前缀校验 + 引用/不安全 map/前缀不匹配回退 | `incremental.test.ts` 24 用例（纯文本、代码块开闭、表格、列表、缩进代码、行内标记、标题、lazy continuation、HTML、引用定义、非追加、CRLF/孤立 CR、未闭合围栏尾换行、嵌套围栏、token 缺 map）；`incremental-fuzz.test.ts` 3 用例 | 通过，逐步与完整解析深度相等 |
| 5 | 未变化代码块不重复高亮（按块缓存高亮结果） | `markdown.vue` 按 `lang+code` 保留 `highlighted`，`queued` Set 去重，stale 剪枝 | `markdown-perf.test.ts` 2 用例（其他块更新不重复高亮、重复相同代码块只高亮一次） | 通过 |
| 6 | 高亮库继续动态加载：无代码块时零高亮请求 | 保留 `import('shiki')` 与 `isHighlightableLang` 门控；plaintext/未知语言不加载 | `markdown-perf.test.ts` 不加载 shiki 模块用例；`shiki-fallback.test.ts` 2 用例；`run-markdown-metrics` 纯文本页 shiki 请求数 0 | 通过 |
| 7 | 保留异步竞态保护、卸载清理、加载失败纯文本降级 | `highlightSeq`/`disposed` 前后与循环内检查；`onScopeDispose` 取消 batcher + `parser.clear()`；shiki 加载失败 catch 降级 | `markdown-async.test.ts` 5 用例、`shiki-fallback.test.ts` 2 用例、`markdown-perf.test.ts` 卸载清理、e2e `markdown-safety`/`streaming`/`interaction` | 通过 |
| 8 | 增量输入与一次性完整解析结果等价的属性/等价测试（未闭合代码块、表格、列表、行内代码等边界） | 增量解析器与完整解析共用同一 markdown-it 引擎与渲染函数 | `incremental.test.ts` 24 + `incremental-fuzz.test.ts` 3（3 种子×160 文档随机编辑、小容量缓存 80 文档、8 篇复杂文档逐字符追加）+ `markdown-perf.test.ts` 流式 DOM 等价 + `run-markdown-cache` 四数据集每步 `equivalent=true` | 通过 |
| 9a | 资源指标一：首屏 JS | `run-markdown-metrics.mjs` 生产构建入口 chunk 网络请求 + gzipSync | `gate-logs/a07-metrics-before.log` / `a07-metrics-after.log` | raw 168458→173969，gzip 67077→68828（+5511 / +1751，约 +2.6%） |
| 9b | 资源指标二：首次代码高亮新增异步请求 | 打开代码块后网络请求增量与文件清单 | 同上，4 个 shiki 相关文件；纯文本页 0 请求 | raw 640048→640048，gzip 253835→253844（+9B），文件数 4 不变 |
| 9c | 资源指标三：全部异步资源 | 构建产物异步 chunk 汇总（raw/gzip） | 同上 | raw 10705175→10705175，gzip 1954818→1954841（+23B），329 JS / 0 CSS 不变 |

## 六、测量方法与数据集环境说明

- **运行环境**：Node v24.11.1、win32 10.0.26300、Intel Core i9-14900HX（32 逻辑核）、内存 63.74GB、
  Chromium 161.0.8219.4、Vue 3.6.0-rc.20。基准在空闲本机运行，未并行其他门禁；端口仅使用分配值
  （基准 5161，e2e 5453，gallery 5463），结束后无残留进程。
- **性能数据集**（`apps/benchmark/src/markdown-perf-data.ts`）：`plain` 200 段共 16690 字符；
  `code` 单代码块 800 行共 34107 字符；`table` 400 行共 10972 字符；`mixed` 96 段 + 120 行代码 +
  160 行表格共 15289 字符。
- **性能场景口径**：`parse-*` 调用 `parseMarkdownBlocks` 10 次取平均；`mount-*` 新建 Vapor 应用挂载
  `FitAiMarkdown` 至 `nextTick`；`update-*` 在挂载完成后向尾部追加一个段落并 `nextTick`；`stream-plain/mixed`
  将全文按 64 字符分片顺序赋值并每片 `await nextTick()`，统计总耗时。预热 3 次 + 正式 10 次，按
  `methodology.mjs` 计算上中位数 / nearest-rank P95 / 最小值；动画禁用、字体就绪、数据确定性生成。
  代码块使用 `text` 语言，不触发 shiki 异步加载；`parse-*`/`mount-*` 在优化前后走同一实现路径
  （`parseMarkdownBlocks` 仅拆出内部函数），其毫秒差视为噪声，优化收益体现在 `update-*` 与 `stream-*`。
- **缓存统计口径**（`run-markdown-cache.mjs`）：四数据集按 64 字符分片逐步驱动
  `IncrementalMarkdownParser`，每步与 `parseMarkdownBlocks(partial)` 做 JSON 深度比较，累计
  `parsedChars` 与 `fullParseChars`、复用/渲染块数，并记录增量/完整/缓存命中步数。
- **三类资源指标口径**（`run-markdown-metrics.mjs`）：对 `apps/benchmark/markdown-metrics` 做 Vite
  生产构建（minify）后经静态服务（端口 5161）用 Chromium 打开页面并抓取网络请求；先渲染纯文本页统计
  首屏入口 JS 与 shiki 请求数（应为 0），再调用 `showCode()` 显示代码块，记录高亮 token 可见前新增的
  异步请求与文件清单；`gzip` 由 Node `zlib.gzipSync` 计算；"全部异步资源"为构建产物异步 chunk 汇总
  （329 个 JS 文件、0 个 CSS），与"首次高亮新增异步请求"（4 个文件）分开统计。`test:consumer` 的
  size-audit 为另一条构建口径（ai-bubble entry 179586/70793 gzip、async 10705175/1954794 gzip；
  ai-full entry 225899/84577 gzip；markdown 组件产物 js 105B、css 4345/1084 gzip），与基准页构建的
  微小 gzip 差异来自构建目标与压缩边界不同。

## 七、优化前后测量数据

### 7.1 解析/挂载/更新/流式耗时（毫秒，中位数；括号内为 min/p95）

| 场景 | 优化前（base） | 优化后（最终） | 中位数变化 |
| --- | --- | --- | --- |
| parse-plain | 0.22（0.2 / 0.24） | 0.21（0.19 / 0.23） | -4.5%（噪声） |
| mount-plain | 0.8（0.7 / 1.3） | 0.9（0.7 / 1） | +12.5%（+0.1ms 噪声） |
| update-plain | 0.4（0.3 / 0.5） | 0.1（0.1 / 0.2） | **-75.0%** |
| parse-code | 0.12（0.1 / 0.13） | 0.11（0.1 / 0.13） | -8.3%（噪声） |
| mount-code | 2.0（1.7 / 3.1） | 2.1（1.9 / 2.5） | +5.0%（噪声） |
| update-code | 1.2（1.1 / 1.4） | 0.2（0.1 / 0.2） | **-83.3%** |
| parse-table | 0.92（0.82 / 1.07） | 0.74（0.69 / 0.76） | -19.6%（噪声） |
| mount-table | 2.3（2.2 / 2.5） | 2.2（2.1 / 2.4） | -4.3%（噪声） |
| update-table | 0.8（0.7 / 1.1） | 0.1（0 / 0.1） | **-87.5%** |
| parse-mixed | 0.37（0.34 / 0.39） | 0.38（0.35 / 0.48） | +2.7%（噪声） |
| mount-mixed | 1.6（1.3 / 1.7） | 1.6（1.5 / 1.7） | 0% |
| update-mixed | 0.6（0.5 / 0.7） | 0.1（0 / 0.1） | **-83.3%** |
| stream-plain | 47（42.5 / 51.5） | 8.3（8 / 8.5） | **-82.3%** |
| stream-mixed | 70.3（68.3 / 74） | 42.6（39.8 / 44.4） | **-39.4%** |

结论：流式高频更新总耗时显著下降（纯文本 -82.3%，混合 -39.4%）；尾部追加更新下降 75%～87.5%；
全量解析/首次挂载路径未改算法，数值在噪声范围内。既有场景 `ai-markdown-streaming` 门禁实测中位数 2.8ms
（min 2.7 / p95 3.4，normalizedMin 1.12），优于基线 min 4.9 / median 5.3 / normalizedMin 1.96
（阈值 0.35），基线未修改。

### 7.2 增量解析缓存统计（64 字符分片流式，逐步等价校验）

| 数据集 | 步数 | 增量/完整 | 解析字符 / 全文累计解析字符（比例） | 复用块 | 渲染块 | 逐步等价 |
| --- | --- | --- | --- | --- | --- | --- |
| plain | 261 | 259 / 2 | 27812 / 2188210（1.3%） | 25988 | 449 | true |
| code | 533 | 532 / 1 | 9102579 / 9107899（99.9%） | 532 | 535 | true |
| table | 172 | 171 / 1 | 950788 / 952156（99.9%） | 171 | 174 | true |
| mixed | 239 | 238 / 1 | 272638 / 1835513（14.8%） | 17931 | 334 | true |

说明：`code`/`table` 的 64 字符分片始终落在同一个未完成代码块/表格块内，尾部即整块，因此解析字符比接近
100%；但稳定前缀块仍被复用、未变化块不重建，`update-code`/`update-table` 在完成块后追加段落只重解析尾部
段落，耗时仍下降 83.3%/87.5%，`stream-mixed` 因混合段落/表格/代码块边界有可复用稳定前缀下降 39.4%。

## 八、等价测试清单与证据

- **新增测试文件与用例数**（均随 `d5580e8` 提交）：
  - `cache.test.ts`（5）：LRU 条目/字符上限淘汰、命中刷新、超限单键不保留、覆盖不重复计字符、clear。
  - `scheduler.test.ts`（9）：帧窗口外立即、同帧跨任务合并、同任务同步、pending 后立即并取消帧回调、
    重复帧回调不重复应用、dispose 取消帧/任务并忽略后续 push、空 dispose、rAF 与宏任务调度/取消、
    无 rAF 回退 `setTimeout(16)`。
  - `incremental.test.ts`（24）：纯文本逐字追加复用前缀；围栏代码块未闭合→闭合→后续段落；未闭合代码块
    在末尾/前有稳定段落；表格逐行追加、被非行文本打断；紧凑/松散/嵌套/有序列表、列表跨空行合并回退；
    缩进代码块合并边界；行内代码/加粗/斜体/链接未闭合到闭合；setext/ATX 标题；引用 lazy continuation；
    原始/未闭合 HTML；引用定义引入或已存在回退；非追加编辑回退并复用块对象；相同内容 cached 零解析；
    空内容/纯空白/CRLF/孤立 CR；未闭合围栏尾换行属于代码内容；列表内嵌套围栏尾部空行；容器内引用定义；
    混合长文档分片每步等价且解析字符显著下降；块缓存受限仍等价；clear 重置；token 缺 map 标记不安全并回退。
  - `incremental-fuzz.test.ts`（3）：固定种子 3 个 × 160 文档随机片段组合与追加/替换/删除编辑逐步等价；
    小容量缓存（maxEntries=2, maxChars=24）80 文档随机编辑逐步等价；8 篇复杂文档（含 CRLF、引用定义、
    嵌套围栏、缩进代码、HTML 注释）逐字符追加逐步等价。每步均断言 `toEqual(parseMarkdownBlocks(content))`。
  - `markdown-perf.test.ts`（8）：同任务 `await nextTick()` 循环逐次同步提交；跨任务同帧合并为帧末一次；
    卸载取消挂起帧/任务无悬空计时器；追加时未变化块 DOM 节点保留且走增量模式；流式渲染 DOM 与一次性完整
    解析一致（代码块/表格/列表/段落）；未变化代码块不重复高亮；重复相同代码块只高亮一次；无代码块/仅
    plaintext/未知语言不加载 shiki 模块。
- **TDD 红灯证据**：先写 `cache/scheduler/incremental/markdown-perf` 4 个测试文件，运行
  `pnpm exec vitest run packages/ai/src/markdown/__tests__/cache.test.ts packages/ai/src/markdown/__tests__/scheduler.test.ts packages/ai/src/markdown/__tests__/incremental.test.ts packages/ai/src/markdown/__tests__/markdown-perf.test.ts`，
  4 个文件全部因 `Failed to resolve import "../cache" / "../scheduler" / "../incremental"` 失败
  （`Test Files 4 failed (4)`，exit 1，`gate-logs/a07-tdd-red.log`）。`incremental-fuzz.test.ts` 在实现期间
  补充以锁定边界修复，随测试提交归档。
- **浏览器/基准等价证据**：`run-markdown-cache.mjs` 四数据集每步 `equivalent=true`；`markdown-perf.test.ts`
  流式 DOM 等价用例通过；e2e `tests/e2e/ai/markdown-safety.spec.ts`、`streaming.spec.ts`、
  `interaction.spec.ts` 与 `tests/e2e/components/a01.spec.ts` 在 4 个 chromium 视口共 88 用例通过。
- **绿灯结果**：markdown 相关单测 10 文件 87 用例全部通过（含既有 `markdown.test.ts` 14、
  `markdown-async.test.ts` 5、`shiki-fallback.test.ts` 2、`parse.test.ts` 14、`link-target.test.ts` 3
  与新增 49 用例）。

## 九、高亮请求与三类资源指标证据

- **纯文本页零高亮请求**：`run-markdown-metrics.mjs` 先渲染纯文本页，统计到 shiki 相关请求数 `0`；
  随后 `showCode()` 后高亮 token 可见 `true`，新增 4 个异步请求。
- **首次代码高亮新增异步请求（4 个文件）**：

| 文件 | 优化前 raw / gzip | 优化后 raw / gzip |
| --- | --- | --- |
| `assets/dist-*.js` | 242023 / 75907 | 242023 / 75918 |
| `assets/wasm-*.js` | 211962 / 158866 | 211962 / 158866 |
| `assets/github-light-*.js` | 11181 / 2504 | 11181 / 2504 |
| `assets/javascript-*.js` | 174882 / 16558 | 174882 / 16556 |
| **合计** | **640048 / 253835** | **640048 / 253844（+9B gzip）** |

- **三类资源指标分开统计**：

| 指标 | 优化前 | 优化后 | 变化 |
| --- | --- | --- | --- |
| 首屏 JS（入口 chunk） | 168458 raw / 67077 gzip | 173969 raw / 68828 gzip | +5511 raw / +1751 gzip（+2.6%） |
| 首次代码高亮新增异步请求 | 640048 raw / 253835 gzip / 4 文件 | 640048 raw / 253844 gzip / 4 文件 | 0 raw / +9B gzip / 文件数不变 |
| 全部异步资源 | 10705175 raw / 1954818 gzip / 329 JS、0 CSS | 10705175 raw / 1954841 gzip / 329 JS、0 CSS | 0 raw / +23B gzip（哈希与压缩边界噪声） |

- **体积审计**（`test:consumer` size-audit）：`ai-bubble` entryJs 179586 raw / 70793 gzip、
  asyncJs 10705175 raw / 1954794 gzip；`ai-full` entryJs 225899 raw / 84577 gzip；markdown 组件产物
  js 105B、css 4345 raw / 1084 gzip，均通过既有预算断言。首屏 JS 增加来自新增的缓存/调度/增量模块，
  未引入新依赖，shiki 异步资源与文件数保持不变。
- **证据日志**：`gate-logs/a07-metrics-before.log`、`gate-logs/a07-metrics-after.log`、
  `apps/benchmark/results/markdown-metrics.json`、`apps/benchmark/results/size-audit.json`。

## 十、门禁命令与结果（实际命令 + exit code，均在最终源码树复跑）

| 门禁 | 实际命令 | 结果 | exit | 日志 |
| --- | --- | --- | --- | --- |
| lint | `pnpm lint` | 0 warnings / 0 errors（1075 文件、96 规则） | 0 | `gate-logs/a07-lint.log` |
| format | `pnpm format:check` | 1290 文件格式正确 | 0 | `gate-logs/a07-format.log` |
| typecheck | `pnpm typecheck` | 无类型错误 | 0 | `gate-logs/a07-typecheck.log` |
| unit | `pnpm test:unit` | 141 文件 / 2007 用例通过（markdown 10 文件 / 87 用例） | 0 | `gate-logs/a07-unit.log` |
| coverage | `pnpm test:coverage` | 全量 98.38% stmts / 94.23% branch / 98.97% funcs / 99.56% lines；markdown 模块 99.27/96/100/100（cache 100/100/100/100、scheduler 100/100/100/100、incremental 100/97.43/100/100、parse 100/95.31/100/100、markdown.vue 96.55/91.11/100/100）；tools 覆盖 13/13 100% PASS | 0 | `gate-logs/a07-coverage.log` |
| build:ui | `pnpm build:ui` | 41 组件构建完成 | 0 | `gate-logs/a07-build-ui.log` |
| build:ai | `pnpm build:ai` | 14 组件构建完成 | 0 | `gate-logs/a07-build-ai.log` |
| package | `pnpm test:package` | 11 文件 / 93 用例通过（与 treeshake 串行） | 0 | `gate-logs/a07-package.log` |
| treeshake | `pnpm test:treeshake` | 6 文件 / 37 用例通过 | 0 | `gate-logs/a07-treeshake.log` |
| consumer | `pnpm test:consumer` | types 3/10、styles 4/14、examples 1/4、size-audit 1/8 全部通过 | 0 | `gate-logs/a07-consumer.log` |
| docs build | `pnpm docs:build` | 构建完成（4.48s） | 0 | `gate-logs/a07-docs-build.log` |
| docs api | `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 | 0 | `gate-logs/a07-docs-api.log` |
| docs coverage | `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/a07-docs-coverage.log` |
| e2e | `FIT_TEST_PORT=5453 FIT_GALLERY_TEST_PORT=5463 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* tests/e2e/ai tests/e2e/components/a01.spec.ts` | 4 视口 project 共 88 用例通过（含 markdown-safety、streaming、interaction、a01） | 0 | `gate-logs/a07-e2e.log` |
| visual | `FIT_TEST_PORT=5453 FIT_GALLERY_TEST_PORT=5463 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=visual-chromium tests/visual/components/a01.spec.ts` | 2 用例通过，视觉基准零改动 | 0 | `gate-logs/a07-visual.log` |
| a11y | `FIT_TEST_PORT=5453 FIT_GALLERY_TEST_PORT=5463 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/components/a01.spec.ts tests/accessibility/ai/ai.spec.ts` | 19 用例通过 | 0 | `gate-logs/a07-a11y.log` |
| perf | `pnpm test:perf` | 6 文件 / 40 用例通过 | 0 | `gate-logs/a07-perf-gate.log` |
| perf scenarios | `pnpm test:perf:scenarios` | 1 文件 / 3 用例通过；`ai-markdown-streaming` median 2.8ms / min 2.7 / p95 3.4 / normalizedMin 1.12（基线未改） | 0 | `gate-logs/a07-perf-scenarios-gate.log` |
| TDD 红灯 | `pnpm exec vitest run packages/ai/src/markdown/__tests__/cache.test.ts packages/ai/src/markdown/__tests__/scheduler.test.ts packages/ai/src/markdown/__tests__/incremental.test.ts packages/ai/src/markdown/__tests__/markdown-perf.test.ts` | 4 文件因模块不存在失败（红灯证据） | 1 | `gate-logs/a07-tdd-red.log` |

补充：`pnpm build:ui`/`pnpm build:ai` 后 `git status --short` 无 tracked 生成物变更；`test:package` 与
`test:treeshake` 串行执行；浏览器测试仅用 5453/5463，基准仅用 5161；未干扰主工作区预览服务（5385/5100），
测试结束无残留服务进程。浏览器验证以 e2e 断言与视觉/无障碍门禁为证据，DOM/类名未变故无需新增截图基准。

## 十一、两轮自检发现与修复及剩余风险与偏差

### 第一轮自检（需求覆盖与等价性）

- 逐项核对 8 项要求 + 三类指标，确认每项有代码、测试与日志证据；补充确定性模糊测试以覆盖边界。
- 发现并修复：**未闭合围栏尾部换行缓存键不一致**——代码块原按原始 source 归一化生成键，逐换行追加时
  不同原文可能命中同键但渲染代码不同，改为语义键 `code\0lang\0code`。
- 发现并修复：**列表内嵌套围栏尾部空行错误复用**——容器块（列表/引用等）内部围栏尾部空行会影响 HTML，
  容器块键改用原始 source，仅叶子块使用归一化键。
- 发现并修复：**孤立 `\r` 行偏移不一致**——换行统计按 `\r\n`、孤立 `\r`、`\n` 各计一次，与 markdown-it
  规范化对齐，CRLF/混合换行逐字符等价通过。
- 发现并修复：**无 pending 仍调度 rAF 导致既有 full-chat 测试计时器数量断言失败**——改为仅存在 pending
  时调度 rAF，同任务更新立即提交并取消挂起帧回调，既有全量单测恢复通过。

### 第二轮自检（工程质量、回归与范围）

- 高亮 watcher 在 `await import('shiki')` 前后与 pending 循环内均检查 `disposed`/`seq`，避免卸载或新更新
  后写入过期结果；同批次重复代码块用 `queued` Set 去重；`onScopeDispose` 同时释放批处理与解析缓存。
- 使用 `shallowRef` 保存块数组，避免深层响应式代理开销；`blocks` 仅在引用变化时赋值，减少无谓 watcher 触发。
- 检查修改范围时发现 `apps/docs/ai/markdown.md` 的说明性改动超出任务卡允许路径，已回退至 base 内容
  （既有文档与当前行为仍一致），并重跑 `docs:build`/`check:api`/`check:coverage`/`format:check` 对齐最终树。
- 核对无既有 perf 基线/阈值、视觉基准、既有 benchmark 脚本、公开入口、锁文件、`TASKS.md` 改动；无残留进程。

### 剩余风险与偏差

- 单个持续增长的大代码块/大表格（如 `stream-code`/`stream-table`）尾部即整块，仍需每步重解析该块
  （parsedChars 比 99.9%）；本轮不做块内 token 级增量以换取与完整解析的严格等价，更新耗时已通过稳定前缀
  复用与块缓存下降 83%～87.5%。
- 帧窗口用 `Date.now()` 估算 16ms 边界（支持注入 scheduler/now 测试）；后台标签页 rAF 节流时跨任务更新会
  延后到下一帧提交，最终结果一致。
- 首屏 JS gzip +1751B（+2.6%）来自新增缓存/调度/增量模块，未做懒加载拆分；shiki 异步资源与文件数不变。
- 高亮缓存按当前块集合剪枝，代码块被移除后重新加入会再次高亮（保持既有语义）；同帧合并下外部若需读取
  更新后 DOM 应等待 `nextTick`/帧末，同任务 `await nextTick()` 循环仍同步提交（既有测试均通过）。
- 未向 `tests/perf` 新增场景/基线（既有完整性测试要求固定 20 场景，任务卡允许用独立基准脚本记录证据），
  证据落在 `apps/benchmark` 新脚本与 `gate-logs/a07-*.log`。
- 性能数字为单机微基准（Windows/Chrome 161/Node 24.11.1），绝对毫秒依赖机器负载；前后同机同口径对比有效。

## 十二、提交记录与结论

| 提交 | 说明 | 文件 |
| --- | --- | --- |
| `d5580e8ebd8cc674e43c1330a7b467d3a2b39e59` | `test(ai): 新增 FitAiMarkdown 增量解析、批处理与高亮缓存测试（TDD 先行）` | 5 个测试文件（+1053） |
| `0bfb6a98c06a3e826474f47b5041df688e2e0202` | `perf(ai): 优化 FitAiMarkdown 增量解析、帧批处理与高亮块缓存` | `cache.ts`、`scheduler.ts`、`incremental.ts`、`parse.ts`、`markdown.vue`（+565/-29） |
| `e3f72f5dabcd807b8b724bb55de0c9ac638032bd` | `test(benchmark): 新增 FitAiMarkdown 解析渲染成本与三类资源指标测量脚本` | 13 个基准页面/脚本文件（+821） |
| 本报告提交 | `docs(ai): 归档 A07 交付报告与门禁日志` | `A07-report.md` + `gate-logs/a07-*.log`（`git add -f`） |

**结论**：8 项优化要求与三类资源指标均已完成并有代码、测试、测量数据与门禁日志证据；公开 API、渲染 DOM、
既有 perf/视觉基线保持不变；全部门禁 exit 0，状态 **READY_FOR_REVIEW**。未执行 push、merge、tag 或部署。
