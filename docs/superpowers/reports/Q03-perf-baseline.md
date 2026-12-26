# Q03 性能基线报告（FitUI 2.0 Vapor）

- 分支：`fit2/q03-perf`（worktree `.worktrees/q03`）
- 数据日期：2026-12-26（同机同浏览器同数据，单日采集）
- 运行入口：`pnpm test:perf`（v2/ 内；浏览器部分沙箱外运行）
- 结果落盘：`v2/apps/benchmark/results/`（gitignore，不提交）；基线入库
  `v2/tests/perf/baseline.json`（回归守卫断言依据）
- 证据日志：`v2/gate-logs/q03-perf-run.log`、`q03-perf-guard-red.log`、
  `q03-perf-guard-green.log`、`q03-perf-guard-inject.log`、`q03-perf-legacy.log`

## 1. 环境快照

| 项 | 值 |
| --- | --- |
| OS | win32 10.0.26300（Windows 11） |
| CPU | AMD Ryzen AI 9 365 w/ Radeon 880M（20 逻辑核） |
| 内存 | 31.12 GB |
| 浏览器 | Chromium 161.0.8219.4（Playwright 无头） |
| Node | v24.12.0 |
| Vue | 3.6.0-rc.20（v2 与 legacy 对照共用同一 vue 运行时，见 §5） |

## 2. 方法论

- 预热 3 次 + 正式 10 次，取中位数与 P95；样本全量落盘 JSON。
- 固定种子确定性数据；关闭动画；等待字体加载完成后计时。
- 内存：`performance.memory.usedJSHeapSize`（仅 Chromium；含浏览器自身分配，
  非组件独占内存）。本机 Chromium 隐私量化导致读数恒定（v2 侧 16,100,000 字节、
  legacy 侧 72,200,000 字节），内存趋势恒为 0，**该口径下内存数据仅供参考，
  不构成无泄漏证明**。
- 回归守卫：`tests/perf/regression.test.ts` 读取最近一次运行结果对照
  `baseline.json`，中位数退化 >10% 判 FAIL；无结果时提示先跑 `test:perf`，
  不静默跳过。守卫经 TDD 红绿 + 人为注入退化验证（guard-inject 日志）。

## 3. v2 基线（8 场景，计划 13.7）

来源：`results/2026-12-26T03-06-51-741Z.json`（= latest.json = baseline.json）。

| 场景 | 规模 | 中位数 ms | P95 ms | 备注 |
| --- | --- | --- | --- | --- |
| button-mount | 首次挂载 1000 个 | 14.0 | 19.0 | |
| button-update | 状态更新 1000 次 | 15.3 | 26.1 | |
| input-update | 受控更新 500 次 | 7.9 | 9.4 | |
| table-render | 1000 行 × 10 列 | 68.5 | 75.0 | |
| table-sort | 1000 行单列排序 | 110.7 | 1396.8 | P95 离群，见 §6 |
| bubble-list | 500 条消息 | 46.9 | 53.4 | |
| streaming | 连续 1000 次增量 | 42.5 | 48.9 | 确定性片段，见 §5 |
| dialog-cycle | 挂载卸载 100 次 | 4.4 | 8.1 | v-show 根 + destroyOnClose body，见 §5 |

**纪律声明：本报告不宣称 Vapor 已产生具体性能提升。** v2 与 1.x 的运行时
（Vapor vs VDOM）、组件实现与场景口径存在差异（§5），对照数据仅供量级参考，
不构成归因结论。

## 4. 1.x 对照（主工作区源码只读，legacy harness）

来源：`results/legacy-latest.json`（2026-12-26T03-12-39-143Z）。
1.x 组件以 VDOM `createApp + h` 驱动（`apps/benchmark/src/legacy/` 目录内，
v2 组件源码零改动）；vue 运行时别名到 v2 `dist/vue.runtime.esm-bundler.js`
（主工作区无顶层 vue 依赖），两侧共用同一 Vue 版本以排除运行时版本差异。

| 场景 | 1.x 中位数 ms | 1.x P95 ms | v2 中位数 ms | 量级对比（非归因） |
| --- | --- | --- | --- | --- |
| button-mount | 38.9 | 62.8 | 14.0 | v2 更快 |
| button-update | 33.0 | 40.7 | 15.3 | v2 更快 |
| input-update | 25.0 | 47.3 | 7.9 | v2 更快 |
| table-render | 100.2 | 136.0 | 68.5 | v2 更快 |
| table-sort | 69.3 | 71.5 | 110.7 | **v2 更慢，立案 PERF-01** |
| dialog-cycle | 60.5 | 62.4 | 4.4 | 口径差异大，见 §5 |
| bubble-list | 不可复现 | — | 46.9 | 1.x 无 AI 组件 |
| streaming | 不可复现 | — | 42.5 | 1.x 无 AI 组件 |

不可复现场景补测方法：待 1.x 侧引入等价 AI 组件（或以等规模纯 DOM 列表 /
文本增量 harness 建立第三方参照）后按同一方法论补测；本报告不编造 1.x 数据。

## 5. 口径差异与偏差披露

1. **legacy harness 为 VDOM 驱动**：1.x 组件本身是 VDOM 组件，harness 仅存在于
   `apps/benchmark/src/legacy/`，不触碰 v2 组件源码与生成器。
2. **Dialog 口径差异**：1.x FModal 为 Teleport body + destroyOnClose 整体卸载
   （每次开合重建 DOM）；v2 FitDialog 根节点 v-show 常驻、仅 body 随
   destroyOnClose 销毁。v2 dialog-cycle 4.4ms 与 1.x 60.5ms 不可直接对比。
3. **Streaming 数据源**：D04 ai-mock 存在 4ms 最小延迟钳制，会污染增量耗时
   测量；改用等价确定性文本片段（同种子、同长度分布）直接驱动增量，禁真实网络。
4. **排序触发方式**：1.x 经 `th.f-table__header-cell--sortable` 点击触发；
   v2 经 FitTable 排序表头触发。两侧均为真实用户路径（点击表头）。
5. **Button loading 标记**：1.x 以 `is-loading` 类断言状态落定；v2 以组件
   loading 态类断言。
6. **内存量化**：见 §2，两侧读数均被 Chromium 隐私量化钳制，趋势恒 0。

## 6. 观察项与立案（性能缺陷只立案，不改组件源码）

- **PERF-01（立案，交 Lead）**：v2 table-sort 中位数 110.7ms，慢于 1.x 69.3ms
  （约 +60%）。样本 [120.1, 110.7, 82.2, 93.9, 421.9, 146, 103.7, 84.2, 88.6,
  1396.8]，中位数口径已受离群值影响小，退化成立。疑似方向：排序比较器 /
  行重建路径，需组件 Owner 定位。
- **OBS-01**：table-sort P95 1396.8ms、次离群 421.9ms，疑 GC 暂停或后台干扰；
  中位数守卫不受影响，建议后续以 `--expose-gc` 或 CDP HeapProfiler 复测归因。
- **OBS-02**：performance.memory 恒定量化的口径限制（§2），内存趋势指标
  在当前环境不可用，如实记录。

## 7. 守卫接线

- `v2/package.json` 仅改动 `test:perf` 一行（Lead 预批准例外）：
  pending.mjs → `node apps/benchmark/run.mjs && vitest run --config tests/perf/vitest.config.ts`。
- `tests/perf/regression.test.ts` + `baseline.json` 入库；`vitest.config.ts`
  独立于根配置（根配置归 Lead）。
- 守卫经 TDD 红绿 + 人为注入退化验证（注入后判 FAIL，恢复后通过；
  见 guard-red / guard-green / guard-inject 日志）。