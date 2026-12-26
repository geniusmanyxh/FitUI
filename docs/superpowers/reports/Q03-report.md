# Q03 交付报告 — 性能基准、构建体积与 Tree Shaking 全矩阵

- 分支：`fit2/q03-perf`（worktree `.worktrees/q03`，base `d7f5e09`）
- 任务卡：`docs/superpowers/tasks/Q03.md`（计划 13.7 / 13.8 / 13.1）
- 基线报告：`docs/superpowers/reports/Q03-perf-baseline.md`（环境快照、方法论、
  8 场景全量数据、1.x 对照、口径偏差）
- 证据日志：`v2/gate-logs/q03-*.log`（perf 运行/守卫红绿/注入、treeshake 红绿、
  package 回归、unit/lint/format/typecheck 门禁）

## 1. 交付物清单

| 交付项 | 位置 | 说明 |
| --- | --- | --- |
| 基准夹具（8 场景） | `v2/apps/benchmark/`（*.html + src/*-entry.ts + src/scenarios/ + src/components/） | 固定种子数据、关闭动画、等待字体；规模按计划 13.7 |
| 运行器 | `v2/apps/benchmark/run.mjs` | 预热 3 + 正式 10；中位数/P95/内存趋势；结果落盘 `results/`（不提交）；`--legacy` 1.x 对照 |
| test:perf 接线 | `v2/package.json`（仅此一行，Lead 预批准） | `node apps/benchmark/run.mjs && vitest run --config tests/perf/vitest.config.ts` |
| 回归守卫 | `v2/tests/perf/{regression.test.ts,baseline.json,vitest.config.ts}` | 基线入库；中位数退化 >10% FAIL；无结果显式失败提示先跑 test:perf |
| 1.x 对照 harness | `v2/apps/benchmark/src/legacy/`（VDOM，只读主工作区 dist） | v2 组件源码零改动 |
| 真实包消费夹具 | `v2/tests/treeshake/real-consumer.ts` | 由 ai-isolation 抽取共享；build+pack+tarball 安装+逐场景真实 vite build |
| 13.8 全矩阵 | `v2/tests/treeshake/real-matrix.test.ts`（10 用例）+ `ai-isolation.test.ts`（行 6/7，重构为复用夹具，断言原样） | 全部 tarball 消费侧构建，非源码别名 |
| 体积审计 | `v2/tests/treeshake/size-audit.test.ts`（8 用例） | minify 开启；首屏/异步切分；raw+gzip；结果落盘 `results/size-audit.json` |

## 2. 两轮自检证据

**第一轮（TDD 红绿 + 注入验证）**

- perf 守卫：先写守卫后落基线 → 红（`q03-perf-guard-red.log`，缺结果/缺基线
  显式失败）；跑基准后绿（`q03-perf-guard-green.log`）；人为注入 >10% 退化 →
  FAIL，恢复后 PASS（`q03-perf-guard-inject.log`）。
- treeshake 新用例：先写测试后写夹具 → 红（`q03-treeshake-red.log`，
  `Cannot find module './real-consumer'`）；实现后绿。
- 基准运行：`q03-perf-run.log`（v2 八场景）、`q03-perf-legacy.log`（1.x 六场景）。

**第二轮（全量回归）**

- treeshake 全量 + package 回归 + unit/lint/format/typecheck 重跑，
  数字见 §7 门禁汇总；日志 `q03-treeshake-final.log`、`q03-package.log`、
  `q03-gates.log`。
- 首轮 treeshake 绿跑（`q03-treeshake-green.log`）曾因冷 pnpm store 安装超时
  （400s）与被终止安装进程残留干扰失败 5 例；缓存就绪后重跑全绿
  （`q03-treeshake-green2.log`），属环境问题而非断言问题，未放宽任何断言。
- 首轮静态门禁（`q03-gates-attempt1.log`）：unit 与 treeshake 构建并行导致
  2 个 vitest worker 启动超时（931/992，非断言失败）；format:check 卡在
  results/ 生成 JSON（oxfmt 折叠短数字数组 vs JSON.stringify 展开）。
  处置：run.mjs 落盘后追加 oxfmt 格式化（不改测量逻辑），存量结果 JSON
  同步格式化；treeshake 结束后串行重跑门禁全绿（`q03-gates.log`）。

## 3. 性能基准（计划 13.7，8 场景）

全量数据、环境快照与方法论见 `Q03-perf-baseline.md`。摘要（中位数/P95，ms）：

| 场景 | v2 中位数 | v2 P95 | 1.x 中位数 | 备注 |
| --- | --- | --- | --- | --- |
| button-mount | 14.0 | 19.0 | 38.9 | |
| button-update | 15.3 | 26.1 | 33.0 | |
| input-update | 7.9 | 9.4 | 25.0 | |
| table-render | 68.5 | 75.0 | 100.2 | |
| table-sort | 110.7 | 1396.8 | 69.3 | **v2 更慢，立案 PERF-01**；P95 离群见 OBS-01 |
| bubble-list | 46.9 | 53.4 | 不可复现 | 1.x 无 AI 组件 |
| streaming | 42.5 | 48.9 | 不可复现 | 1.x 无 AI 组件 |
| dialog-cycle | 4.4 | 8.1 | 60.5 | 口径差异大（v-show 根 vs 整体卸载），不可直接对比 |

**纪律声明：不宣称 Vapor 已产生具体性能提升。** 两侧运行时、组件实现与场景
口径存在差异，对照仅供量级参考，不构成归因结论。内存读数被本机 Chromium
隐私量化钳制（趋势恒 0），仅如实记录（OBS-02）。

## 4. Tree Shaking 全矩阵（计划 13.8，10 行全覆盖）

全部基于独立消费项目安装 `@geniusmanyxh/fit-ui` / `fit-ai` tarball 后真实
`vite build`（minify off 保证标记可检索），JS/CSS 全文按类名/主题标记检索；
首屏 = index.html 直接引用的 js/css。主题唯一标记 `--fit-teal-600:`。

| 行 | 场景 | 用例 | 断言要点 | 结果 |
| --- | --- | --- | --- | --- |
| 1 | 自动导入仅 FitButton | real-matrix「行 1」（包级 `/vite` Vapor 插件） | fit-button 在；table/select/dialog/fit-ai- 零残留；主题仅 1 次 | PASS |
| 2 | Button+Input 子路径 | real-matrix「行 2」 | 两组件 JS+CSS 在；table 零残留；公共主题去重仅 1 次 | PASS |
| 3 | 未使用组件库 | real-matrix「行 3」 | JS 无 fit-* 类名；CSS 无 `--fit-`/`.fit-` | PASS |
| 4 | Resolver 自动 JS+类型+CSS | real-matrix「行 4」 | FitUIResolver 返回子路径可静态导入；JS+CSS 关联；vue-tsc --noEmit 通过 | PASS |
| 5 | 异步 import Table | real-matrix「行 5」 | 首屏 JS/CSS 不含 Table；异步 chunk 含 | PASS |
| 6 | 仅 Core 无 AI+Markdown+Shiki | ai-isolation「场景 A」 | fit-ai- / markdown-it / shiki 标记零残留 | PASS |
| 7 | AI Bubble 不引全量 AI | ai-isolation「场景 B」 | Bubble+markdown-it 在；其余 AI/Core 组件零残留；shiki 仅异步 chunk | PASS |
| 8 | 单 Icon 不引全集 | real-matrix「行 8」 | check 图标数据在、close 数据零残留；其他组件零残留（内联图标，见 §8 偏差 1） | PASS |
| 9 | 全量入口正常 | real-matrix「行 9」 | full 注册含全部组件与样式；主题仍仅 1 次 | PASS |
| 10 | tarball 独立构建+类型检查 | real-matrix「行 10」 | Button/Input/Select/Table 类型化应用真实构建 + vue-tsc 通过 | PASS |
| 补充 | C11a FitSelect 按需 | real-matrix「C11a」 | select 在；button/table/code-block 零残留 | PASS |
| 补充 | C11b CodeBlock 高亮异步 | real-matrix「C11b」 | 自研 tokenizeJs 仅异步 chunk；全程零 shiki（见 §8 偏差 2） | PASS |

另有 ai-isolation「tarball 清单」用例：AI 依赖锁定具体版本
（markdown-it 15.2.1 / shiki 4.8.2）、Core 零运行时依赖、exports 全部指向
dist 不泄漏源码路径。既有 `matrix.test.ts`（8 例）与 `tests/package/`（48 例）
断言零改动，全量回归通过。

## 5. 构建体积审计（minify 开启，tarball 消费侧）

数据落盘 `v2/apps/benchmark/results/size-audit.json`（results/ 不提交，本节
附数据）。口径：首屏 = index.html 直接引用 js/css；gzip = 逐文件 gzipSync
求和；逐组件 = tarball dist `<dir>/index.js` + `style.css` 入口文件
（不含共享 chunk 与公共主题）。

### 场景体积（首屏入口 + 异步 chunk；kB = 1000 字节）

| 场景 | 首屏 JS raw | 首屏 JS gzip | 首屏 CSS raw | 首屏 CSS gzip | 异步 JS raw | 异步 JS gzip |
| --- | --- | --- | --- | --- | --- | --- |
| plain（vue 底噪） | 37.28 | 14.64 | 0 | 0 | 0 | 0 |
| button-only | 45.98 | 17.66 | 9.46 | 2.00 | 0 | 0 |
| button+input | 65.82 | 24.37 | 12.72 | 2.48 | 0 | 0 |
| ui-full | 204.13 | 65.87 | 90.98 | 12.02 | 3.36 | 1.40 |
| ai-bubble | 170.35 | 67.30 | 6.92 | 1.77 | 10705.18 | 1954.88 |
| ai-full | 185.04 | 72.93 | 17.78 | 3.16 | 10705.18 | 1954.93 |

- 增量口径：FitButton 相对 plain 底噪 +8.70kB raw / +3.02kB gzip（JS），
  CSS +9.46kB / +2.00kB（含公共主题）；再加 FitInput +19.85kB / +6.72kB（JS）。
- ui-full 异步 3.36kB 为 CodeBlock 自研 tokenizer chunk；ai-bubble / ai-full
  异步 10.7MB 为 shiki 全量 bundle（见 OBS-03），首屏零 shiki。
- 排序断言全部通过：plain < button-only < button+input < ui-full；
  button-only < ui-full；ai-bubble < ai-full；所有非空产物 gzip < raw。

### 逐组件 dist 入口体积（tarball 口径）

**口径警示**：dist `<dir>/index.js` 为 re-export 存根（约 93–360 字节），
实现位于共享 chunk，故逐组件 JS 入口字节不代表组件全部成本；组件真实增量
以上表场景差值为准。CSS 为组件独立样式文件（不含公共主题）。全量数据见
`size-audit.json`，摘录（raw 字节 / gzip 字节）：

| 组件 | JS 入口 raw/gzip | CSS raw/gzip |
| --- | --- | --- |
| ui/button | 251 / 147 | 7522 / 1804 |
| ui/input | 97 / 100 | 4089 / 1105 |
| ui/table | 97 / 98 | 4148 / 1320 |
| ui/select | 99 / 101 | 6906 / 1785 |
| ui/dialog | 99 / 101 | 4122 / 1359 |
| ui/form | 360 / 203 | 2379 / 742 |
| ui/icon | 139 / 126 | 572 / 285 |
| ui/code-block | 106 / 109 | 3117 / 908 |
| ai/bubble | 101 / 103 | 4568 / 1423 |
| ai/bubble-list | 110 / 112 | 1861 / 775 |
| ai/markdown | 105 / 105 | 4246 / 1066 |
| ai/chat | 97 / 102 | 1048 / 580 |
| ai/sender | 101 / 103 | 4206 / 1301 |
| ai/prompts | 103 / 104 | 2871 / 972 |

（ui 35 组件 + ai 6 组件全部盘点通过，其余见 JSON；极小存根 gzip 含头部
开销可略大于 raw，属正常现象，不参与 gzip<raw 断言。）

### 与 ADR-001 阶段 0 基线对照

ADR-001 阶段 0 基线：`pnpm playground:build` 纯 Vapor 应用 JS 43.95kB /
gzip 16.87kB。本次审计口径不同，不能直接对比：

1. **对象不同**：阶段 0 是 playground 应用整体产物（含应用自身代码与路由）；
   本次是独立消费项目按场景最小应用（plain 底噪 + 组件增量）。
2. **来源不同**：本次组件代码来自发布 tarball dist（pnpm pack 后安装），
   非工作区源码别名构建。
3. **切分不同**：本次区分首屏入口与异步 chunk（shiki / tokenizer 均异步），
   阶段 0 未做该切分。

量级对照：本次 plain 底噪 37.28kB / gzip 14.64kB，低于阶段 0 playground
43.95kB / 16.87kB（playground 含应用自身代码）；button-only 45.98kB /
17.66kB 与阶段 0 基线同量级。首屏口径未见异常增长；shiki 异步 chunk
体积立案 OBS-03（不影响首屏）。

## 6. 异常立案清单（性能缺陷只立案，禁改组件源码）

- **PERF-01（立案，交 Lead）**：v2 table-sort 中位数 110.7ms 慢于 1.x
  69.3ms（约 +60%）。疑似方向：排序比较器 / 行重建路径，需组件 Owner 定位。
- **OBS-01**：table-sort P95 1396.8ms、次离群 421.9ms，疑 GC 暂停或后台
  干扰；中位数守卫不受影响，建议 `--expose-gc` 或 CDP HeapProfiler 复测归因。
- **OBS-02**：performance.memory 被 Chromium 隐私量化钳制（v2 恒
  16,100,000 字节 / legacy 恒 72,200,000 字节），内存趋势指标当前环境不可用。
- **OBS-03（体积观察，交 Lead）**：AI markdown 经 `import('shiki')` 动态引入
  全量 bundle，异步 chunk 达 10.7MB raw / 1.95MB gzip（含全部语言/主题/wasm）。
  首屏零 shiki、不阻塞首屏，但首次高亮需下载该 chunk。可选优化方向：
  `shiki/core` + 按语言白名单注册（组件源码改动归 Owner，本任务只立案）。

## 7. 门禁汇总

| 门禁 | 结果 | 证据日志（v2/gate-logs/） |
| --- | --- | --- |
| test:perf 运行器（v2 八场景 + legacy 六场景） | 全部采集成功 | q03-perf-run.log / q03-perf-legacy.log |
| perf 回归守卫 | 3/3 通过（含结果 JSON 格式化后复跑） | q03-perf-guard-green.log / q03-perf-guard-final.log |
| test:package | 48/48 通过（5 文件，既有断言零改动） | q03-package.log |
| test:treeshake 全量 | 29/29 通过（matrix 8 + ai-isolation 3 + real-matrix 10 + size-audit 8） | q03-treeshake-final.log |
| test:unit | 992/992 通过（70 文件） | q03-gates.log |
| lint（oxlint） | 0 警告 0 错误（676 文件） | q03-gates.log |
| format:check（oxfmt） | 全部通过（841 文件） | q03-gates.log |
| typecheck（vue-tsc --noEmit） | 0 错误 | q03-gates.log |

首轮环境性失败与重跑披露见 §2 / §8 偏差 9（q03-gates-attempt1.log、
q03-treeshake-green.log 保留为证据）。

## 8. 偏差与口径披露清单

1. **行 8 单图标**：真实包无 `./icons` 子路径（`@fit-internal/icons` 为
   private 内部包），改用内联单图标数据（check）注册验证「单图标在、
   其余图标零残留」，语义等价。
2. **C11 口径修正**：Core FitCodeBlock 高亮为自研 tokenizer（tokenizeJs
   异步 chunk），shiki 仅用于 AI markdown 渲染。C11b 按实际实现断言
   「tokenizer 异步 + 零 shiki」，而非「shiki 异步」。
3. **legacy harness 为 VDOM 驱动**：1.x 组件本身是 VDOM 组件，harness 仅存在
   于 `apps/benchmark/src/legacy/`；vue 运行时别名到 v2 同一份
   3.6.0-rc.20 esm-bundler（主工作区无顶层 vue），两侧同 Vue 版本。
4. **Dialog 口径**：1.x FModal Teleport + destroyOnClose 整体卸载 vs v2
   FitDialog v-show 根常驻，dialog-cycle 数据不可直接对比。
5. **Streaming 数据源**：D04 ai-mock 有 4ms 最小延迟钳制会污染测量，改用
   等价确定性文本片段（同种子同长度分布），禁真实网络。
6. **内存量化**：见 OBS-02，读数仅供参考，不构成无泄漏证明。
7. **冷 store 安装超时**：首轮 treeshake 绿跑 5 例失败为环境原因
   （pnpm 冷 store 安装超 400s、被终止安装进程残留干扰 node_modules），
   缓存就绪后重跑全绿；未放宽断言、未删除用例。
8. **results/ 不提交**：基准与体积结果 JSON 落盘 `apps/benchmark/results/`，
   gitignore 归 Lead 合并后处理；入库断言依据为 `tests/perf/baseline.json`。
   results/ 被 gitignore 前受 format:check 覆盖，run.mjs 已在落盘后调用
   oxfmt 保证门禁稳定（该改动晚于基准采集，仅格式化输出、不影响测量逻辑
   与已采集数据）。
9. **环境性重跑**：unit 首轮 2 个 worker 启动超时（与 treeshake 构建并行
   争抢资源）、treeshake 首轮冷 store 安装超时，均在串行/缓存就绪后重跑
   全绿；未放宽断言、未删除用例。

## 9. 约束遵守

- 组件源码 / 生成器 / internal / playwright.config / 锁文件 / 根配置零改动。
- `v2/package.json` 仅 `test:perf` 一行（Lead 预批准例外）。
- `tests/package/` 既有断言零改动；`ai-isolation.test.ts` 仅重构夹具引用，
  断言原样保留。
- 新文件均经 `pnpm exec oxfmt`；LF / 两空格 / 单引号 / 无分号。
- 浏览器基准显式端口（FIT_PLAYGROUND_PORT=5125），沙箱外运行。