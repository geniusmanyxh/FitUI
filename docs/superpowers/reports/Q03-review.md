# Q03 独立评审报告 — 性能基准、构建体积与 Tree Shaking 全矩阵

- 评审角色：独立代码评审代理（非开发代理，未修改任何源码/测试/配置）
- 评审对象：分支 `fit2/q03-perf`，worktree `.worktrees/q03`
- 评审区间：base `d7f5e09` → tip `df48cc4`（4 提交，56 文件，+3108/−210）
- 评审依据：`docs/superpowers/tasks/Q03.md`（验收标准）、AGENTS.md、计划 13.7/13.8/13.1
- 评审日期：2026-12-26

## 0. 结论

**ACCEPTED_WITH_MINOR**（无 major；4 项 minor + 2 项信息级备注，均不阻塞集成）。

Q03 为零组件源码改动的纯测试/基准任务，diff 全部落在任务卡 allowed_paths 与
gate-logs 证据归档例外内；冻结文件零 diff；`v2/package.json` 仅 `test:perf` 一行
（Lead 预批准例外）；既有断言零放松（ai-isolation 断言块经逐字节比对原样保留）；
无 skip/only/todo；TDD 红绿与注入验证证据真实。PERF-01 立案材料充分。
§8 偏差 9 项（任务简报称 8 项，实际报告列 9 项，见 §7 备注）逐条评估均可接受。

## 1. 范围与合规扫描

### 1.1 提交链（逐条核对）

| SHA | 标题 | 核对结论 |
| --- | --- | --- |
| f856855 | feat(benchmark): 落地13.7八场景基准夹具与运行器并接线test:perf | 仅 apps/benchmark + package.json 单行，合规 |
| 15652cd | test(perf): 性能回归守卫与基线入库（TDD红绿+注入验证） | 仅 tests/perf 三文件，合规 |
| c53a5de | test(treeshake): 13.8真实包全矩阵10行+构建体积审计 | 仅 tests/treeshake（real-consumer/real-matrix/size-audit + ai-isolation 夹具重构），合规 |
| df48cc4 | docs(reports): Q03性能基线与交付报告 | 两份报告 + q03-* 证据日志归档，合规 |

### 1.2 allowed_paths 合规

56 个变更文件分布：`v2/apps/benchmark/**`（34）、`v2/tests/perf/**`（3）、
`v2/tests/treeshake/**`（4）、`v2/package.json`（1）、
`docs/superpowers/reports/Q03-report.md` 与 `Q03-perf-baseline.md`（2）、
`v2/gate-logs/q03-*.log`（12，AGENTS.md §7 证据归档例外，仅本任务证据）。
**无越界文件**。`tests/package/` 零 diff（任务卡允许"仅新增"，实际新增消费用例
落在 treeshake/real-matrix，符合交付项 5 的归属）；`matrix.test.ts` 零 diff。

### 1.3 冻结文件扫描（零 diff 确认）

`git diff --name-status d7f5e09..df48cc4` 全清单中不含：pnpm-lock.yaml、
pnpm-workspace.yaml、playwright.config.ts、v2/internal/**（含 ui 源码与
testing）、v2/packages/**（含 ai types.ts）、任何 app.vue、根配置、
.github/workflows、.husky、AGENTS.md、公共 tsconfig、根 vitest.config.ts。
`v2/apps/benchmark/package.json` 亦零 diff（运行器经 createRequire 从 v2 根 /
internal/testing 解析依赖，run.mjs:17-28，未新增依赖、未动锁文件）。

### 1.4 package.json 单行例外

唯一改动（v2/package.json:22）：

```diff
-    "test:perf": "node scripts/pending.mjs Q03 test:perf",
+    "test:perf": "node apps/benchmark/run.mjs && vitest run --config tests/perf/vitest.config.ts",
```

与 Lead 预批准口径一致：运行器先行、守卫随后，守卫不会消费陈旧结果。

### 1.5 断言放松 / 跳过 / 硬编码超时扫描

- ai-isolation.test.ts：将 base 与 tip 的 `describe(` 起断言块分别提取后
  `diff -u` 比对，**逐字节一致**（ASSERTIONS_IDENTICAL）；重构仅删除夹具代码
  并改 import 指向 real-consumer.ts，3 条隔离断言原样保留。
- 新增测试文件 grep `.skip(/.only(/.todo(/xit(/xdescribe(`：零命中。
- 超时设置核查：real-matrix/size-audit 每用例 480s（覆盖冷安装 400s + 真实
  构建），tests/package/vitest.config.ts testTimeout/hookTimeout 240s 为既有
  配置零改动；超时是预算而非断言替代，所有用例均有实质断言，未见以超时掩盖
  失败的迹象。
- `git diff --check`：仅 gate-logs/*.log 存在尾随空白/EOF 空行（终端原始输出
  逐字归档所致，属证据保真，信息级备注，不构成违规；格式化日志会篡改证据）。

## 2. perf 基准设计评审（计划 13.7）

### 2.1 场景覆盖与规模

8 场景全部落地且规模符合任务卡：button-mount 1000、button-update 1000、
input-update 500、table-render 1000×10、table-sort 1000、bubble-list 500、
streaming 1000 增量、dialog-cycle 100 次。legacy 对照 6 场景（AI 两场景 1.x
无组件，如实记录不可复现与补测方法，未编造数据）。

### 2.2 测量方法

- 预热 3 + 正式 10（run.mjs:88-89），符合计划 13.7；样本全量落盘 JSON。
- 确定性数据（data.ts 固定公式，legacy/data.js 同公式逐项一致）；禁动画 +
  等待字体（scenarios/page.ts 与 legacy/page.js 完全同口径）；每次运行全新
  挂载保证初态一致，运行后 unmount + host.remove() 清理。
- 更新类场景有负载自检防空转计时：button-update.ts:20-22（aria-busy=1000）、
  input-update.ts:21-24（500 框受控值）、bubble-list.ts:17-19（500 条）、
  streaming.ts:27-30（末片段已渲染）。legacy 侧自检更全（含挂载计数、排序
  升序态、Dialog body 挂载/wrapper 卸载）。
- 内存口径如实披露：performance.memory 仅 Chromium、含浏览器自身分配、本机
  隐私量化钳制致趋势恒 0（OBS-02），未冒充无泄漏证明。
- 守卫设计良好：阈值锁死 0.1（regression.test.ts:60 断言 threshold===0.1，
  防静默放宽）；缺基线/缺结果显式抛错提示先跑 test:perf（:40-54），不静默
  跳过；逐场景中位数退化 >10% 收集违规后断言空数组（:69-88）。TDD 红
  （q03-perf-guard-red.log 3 failed）→ 绿 → 人为注入 table-render 82.2ms 对
  68.5ms 退化 20% 判 FAIL（q03-perf-guard-inject.log）→ 恢复绿，证据链完整。

### 2.3 legacy 对照公平性

- 两侧同机同浏览器同数据同预热/样本量；vue 运行时别名到同一份 3.6.0-rc.20
  esm-bundler（run.mjs:70-80），排除运行时版本差异。
- 已披露的口径差异：1.x VDOM createApp+h vs v2 Vapor（范式差异即对照对象，
  报告明确"不宣称 Vapor 已产生具体性能提升"，纪律合规）；1.x 消费预构建
  dist、v2 消费源码经 vite dev 转换；Dialog 整体卸载 vs v-show 根 +
  destroyOnClose body；排序触发 th vs button（均真实用户路径）。
- 只读核验：dialog.vue:167 根节点 v-show、:202 `v-if="!destroyOnClose || open"`
  body——dialog-cycle 传 destroy-on-close 确实驱动 body 真实挂载/卸载，
  4.4ms/100 次口径成立但与 1.x 60.5ms 不可直接对比（报告已声明）。
- 结论：对照作为"量级参考"公平且披露充分；不构成归因依据的边界划清了。

### 2.4 方法学 minor（见 §9 M1/M2）

v2 侧部分场景缺后置自检（与 legacy 不对称）；中位数取上中位元素、n=10 时
P95 即最大值。两者均不影响 PERF-01 结论与守卫有效性。

## 3. treeshake 29 断言评审（计划 13.8）

构成：matrix 8（零改动）+ ai-isolation 3（断言原样）+ real-matrix 10 +
size-audit 8 = 29，与 q03-treeshake-final.log（29 passed，treeshake_exit=0）
一致。

- **真实性**：全部经 ensurePacked（generate+build+pnpm pack）→ 独立消费项目
  `--ignore-workspace` 安装 tarball → 真实 `vite build`，非源码别名
  （real-consumer.ts:41-65、78-217、238-257），满足任务卡"禁止仅凭源码路径
  别名判断"。minify off 保证标记可检索（矩阵侧），体积审计侧 minify 开启
  （vite.size.config.ts），两口径分离正确。
- **13.8 十行覆盖**：行1 自动导入（包级 /vite Vapor 插件，real-matrix:40-64）、
  行2 子路径+主题去重（:66-89）、行3 零残留（:91-99）、行4 Resolver+类型
  （:101-131，含 FitAiBubble 返回 undefined 的 Core/AI 边界断言与消费侧
  vue-tsc）、行5 异步 Table 首屏不含（:133-140）、行6/7 由 ai-isolation 场景
  A/B 覆盖（断言原样）、行8 单图标（:142-165，内联数据偏差见 §7）、行9 full
  全量+主题唯一（:167-187）、行10 多组件类型化构建+vue-tsc（:189-226）；
  补充 C11a/C11b（:228-274）。主题唯一标记 `--fit-teal-600:` 计数=1 的断言
  在行1/2/4/9 重复把关，公共主题去重口径严格。
- **size-audit 8**：plain 底噪→button-only→button+input→ui-full 排序断言、
  ai-bubble<ai-full、非空产物 gzip<raw（size-audit.test.ts:189-202）；逐组件
  盘点遍历 generated/manifest.json 全量组件（:170-187），dist 存根口径警示
  已在报告 §5 披露（存根字节≠组件全成本，增量以场景差值为准），诚实。
- **断言强度**：零残留断言用全文 not.toContain（JS+CSS 双查），首屏/异步按
  index.html 直接引用切分，口径与既有 matrix.test.ts 一致；未见放松。

## 4. 夹具健壮性（首轮超时事故根因缓解评估）

首轮事故链（Lead 已定性环境噪音）：三复跑并行 CPU 争用 + 冷 pnpm store 安装
超 400s 预算被终止 → 半残 node_modules → ENOENT。现有缓解：

1. 安装结果按 sha256(双 tgz + package.json) 哈希缓存（real-consumer.ts:193-197），
   **新增 pkgJson 入哈希**（Q02 原版仅双 tgz），devDeps 变化可触发重装——改进。
2. marker 仅在安装成功后写入（:214），失败下次必然重试；tgz 变化删锁强制
   重解析（:200），避免 pnpm 信任旧锁 integrity。
3. 构建+pack 惰性 memoized（:41-65）避开 beforeAll hookTimeout；
   tests/package/vitest.config.ts `fileParallelism: false` 串行避免夹具竞争
   （既有配置，零改动）。
4. Lead 程序性缓解：fix 复跑前置 clean-consumer-cache（lead-q03-fix.log
   `CLEAN_EXIT=0`），并错峰串行。

**残留缺口（M3）**：安装被终止后代码层不自动清理半残 node_modules（仅删锁），
400s 预算对真冷 store 仍可能不足；当前依赖 Lead 清缓存步骤兜底。属可接受的
minor，建议后续在 install 失败分支清理 node_modules 或引入一次重试。

## 5. PERF-01 立案材料评估（不重复立案，仅评材料）

材料充分，支持 Lead"不阻塞集成"裁决：

- 数据完整：Q03-perf-baseline.md:91-94 给出 v2 全样本
  [120.1, 110.7, 82.2, 93.9, 421.9, 146, 103.7, 84.2, 88.6, 1396.8]，
  10/10 样本均慢于 1.x 中位数 69.3ms——退化非离群值假象；即便按标准中位数
  （107.2ms）计算仍慢约 +55%，结论稳健。
- 环境快照（设备/浏览器/Node/Vue）、方法论（预热/样本/禁动画/等字体）、
  两侧触发路径、疑似方向（排序比较器/行重建路径）齐备；原始样本 JSON 落盘
  results/（不提交，报告附数据）可追溯。
- 守卫口径正确：vs 已立基线（baseline.json table-sort=110.7）而非 vs 1.x，
  与 Lead 裁决一致；PERF-01 不阻塞集成但移交 Owner 归因，处置路径清晰。
- 补强建议（非阻塞）：归因复测时按 OBS-01 建议控制 GC/后台干扰，并给
  table-sort 增加排序落定自检（M1）。

## 6. OBS-01~03 逐条评估

| 项 | 内容 | 评估 |
| --- | --- | --- |
| OBS-01 | table-sort P95 1396.8ms、次离群 421.9ms，疑 GC/后台干扰 | **可接受**。n=10 时 P95 即最大值（M2），离群不影响中位数守卫；建议 --expose-gc / CDP HeapProfiler 复测合理。注意首轮三复跑并行争用亦是离群诱因，与 Lead 环境噪音定性吻合 |
| OBS-02 | performance.memory 隐私量化钳制，趋势恒 0 | **可接受**。如实记录口径限制、不冒充无泄漏证明，符合任务卡"如实记录口径"；长期建议改用 CDP Performance.getMetrics 或 --enable-precise-memory-info 获取真实内存趋势 |
| OBS-03 | AI markdown import('shiki') 全量 bundle 异步 chunk 10.7MB raw / 1.95MB gzip | **可接受且材料充分**。首屏零 shiki 经 ai-isolation 场景 B 与 size-audit 双重验证；体积、触发路径、优化方向（shiki/core+语言白名单）齐备；只立案不改组件源码，纪律合规。首次高亮下载成本是真实用户体验风险，建议 Lead 排期 |

## 7. 报告 §8 偏差逐条定性（实际 9 项）

| # | 偏差 | 定性 | 说明与长期风险 |
| --- | --- | --- | --- |
| 1 | 行8 单图标改内联数据（真实包无 ./icons 子路径） | 可接受 | @fit-internal/icons 为 private，内联 check 注册验证"单图标在/其余零残留"语义等价（real-matrix:142-165）。长期：若将来公开 icons 出口，应改回真实图标集消费 |
| 2 | C11b 断言自研 tokenizer 异步而非 shiki 异步 | 可接受 | 与实现事实一致（Core 高亮=tokenizeJs，shiki 仅 AI markdown），断言"首屏不含 tokenizeJs/异步含/全程零 codeToHast"强度不降。长期：C11 任务卡口径应同步修正避免后人误读 |
| 3 | legacy harness VDOM 驱动 + vue 别名同版本 | 可接受 | 1.x 本就是 VDOM 组件，harness 限于 apps/benchmark/src/legacy/，v2 源码零触碰；同 Vue 版本排除版本漂移。长期：1.x 预构建 dist 可能滞后于 1.x 源码，对照仅作量级参考的定位应保留 |
| 4 | Dialog 口径差异（v-show 根 vs 整体卸载） | 可接受 | 已核验 destroyOnClose 确实驱动 body 挂载/卸载（dialog.vue:202）；报告明确"不可直接对比"，未据此宣称提升。长期：如需可比，应统一为整体卸载口径或另立同口径场景 |
| 5 | Streaming 弃 ai-mock 改等价确定性片段 | 可接受 | 任务卡明示"或等价确定性数据"；4ms 钳制污染计时的理由成立，同种子同长度分布、禁网络合规 |
| 6 | 内存量化（OBS-02） | 可接受 | 见 §6 |
| 7 | 冷 store 安装超时致首轮 5 例失败 | 可接受 | 环境原因证据链完整（green.log 失败→green2.log 全绿），断言零放松（§1.5 比对）；残留缺口见 M3 |
| 8 | results/ 不提交 + run.mjs 落盘后 oxfmt | 可接受 | Lead 明示合并后加 gitignore；入库断言依据为 baseline.json 不受影响。fragility：gitignore 前 format:check 覆盖未跟踪 results/，size-audit.json 由测试直写未经 oxfmt（M4）；评审复跑 format:check 实测 843 文件全过（§8.3），脆弱点本次未触发 |
| 9 | unit 首轮 2 worker 启动超时（并行争用） | 可接受 | 与 Lead 环境噪音定性一致；串行重跑 992/992（q03-gates.log:200-205），非断言失败。评审复跑再现同模式（4 worker 启动超时、零断言失败），串行重试 992/992 全绿（§8.3），佐证环境定性 |

备注：任务简报称"§8 偏差 8 项"，交付报告实际列 9 项（第 9 项为环境性重跑
披露），本评审按实际 9 项逐条评估，计数差异为信息级。

## 8. 门禁证据与复跑结果

### 8.1 开发自报证据消费（v2/gate-logs/，已核对原始日志）

| 门禁 | 结果 | 证据 |
| --- | --- | --- |
| test:perf 运行器 | v2 八场景 + legacy 六场景全部采集 | q03-perf-run.log / q03-perf-legacy.log |
| perf 守卫 TDD 红 | 3 failed（缺基线/缺结果显式失败） | q03-perf-guard-red.log |
| perf 守卫注入 | table-render 退化 20% 判 FAIL | q03-perf-guard-inject.log |
| perf 守卫绿 | 3/3 | q03-perf-guard-green.log / q03-perf-guard-final.log |
| test:treeshake | 29/29，treeshake_exit=0 | q03-treeshake-final.log |
| test:package | 48/48（5 文件），package_exit=0 | q03-package.log |
| test:unit | 992/992（70 文件），unit_exit=0 | q03-gates.log:200-205 |
| lint | 0 警告 0 错误（676 文件） | q03-gates.log:211-213 |
| format:check | 841 文件全过 | q03-gates.log:221-223 |
| typecheck | 0 错误 | q03-gates.log:229 |

### 8.2 Lead fix 复跑日志消费（treeshake/perf 禁自跑，消费日志）

日志：`C:/Users/16245/AppData/Local/Temp/fitui-6-lead/lead-q03-fix.log`
（START 2026-12-26T13:41:35 → END 2026-12-26T13:52:53，前置
clean-consumer-cache CLEAN_EXIT=0）。已收口，逐项核对原始日志：

| 项 | 结果 |
| --- | --- |
| GATE_EXIT[test-treeshake] | **0**（4 文件 29/29 passed：size-audit 8 + real-matrix 10 + matrix 8 + ai-isolation 3） |
| GATE_EXIT[test-perf] | **0**（运行器 v2 八场景全采集 + 守卫 3/3 passed） |
| Q03_FIX_FAIL= | **0** |

备注：fix 复跑为错峰串行且缓存已预热（plain 场景冷安装 327s 在预算内完成），
perf 守卫以本次新鲜结果对已立基线判定通过（本次 table-sort 中位数 74.6ms，
低于基线 110.7ms）。这不推翻 PERF-01：守卫口径是"vs 已立基线不得退化 >10%"，
立案基线仍锁 110.7ms，且本次 P95 仍达 1072.5ms，OBS-01 离群现象依旧存在，
归因复测（控制 GC/后台干扰）仍必要。

### 8.3 评审独立复跑（错峰：确认 Q03_FIX_FAIL= 出现后执行）

环境：`LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 FIT_PLAYGROUND_PORT=5125
FIT_TEST_PORT=5366 FIT_GALLERY_TEST_PORT=5376`，cwd=.worktrees/q03/v2。

日志：`C:/Users/16245/AppData/Local/Temp/fitui-q03-review/review-gates.log`
（START 13:54 → END 14:15:12，确认 §8.2 Q03_FIX_FAIL=0 收口后错峰启动）与
`review-unit-retry.log`（unit 串行重试）。

| 门禁 | 预期 | 评审复跑结果 |
| --- | --- | --- |
| lint | 0/0 | **0 警告 0 错误**（676 文件），exit 0 |
| format:check | 全过 | **843 文件全过**（含未跟踪 results/ 产物），exit 0 |
| typecheck | 0 错误 | **0 错误**，exit 0 |
| test:unit | 992 | 首轮 66 文件 952/952 passed + **4 个 fork worker 启动超时**（alert/empty/loading-directive/skeleton 未能启动，零断言失败，exit 1）；按预案串行重试一次 `vitest run --no-file-parallelism`：**70 文件 992/992 passed，exit 0**（1394.6s） |
| test:package | 48 | **5 文件 48/48 passed**，exit 0（73.5s，消费预热缓存） |

unit 首轮失败定性为环境噪音（`[vitest-pool-runner]: Timeout waiting for
worker to respond`，与 §7 第 9 项开发首轮现象同模式；本机 jsdom 环境初始化
重、fork 启动争用），非断言失败，串行重试全绿后不推翻结论。重试已如实披露。

（test:treeshake / test:perf 按评审约束未自跑，结论以 §8.2 消费日志为准。）

## 9. 问题清单

### Major

无。

### Minor

- **M1 场景自检不对称**：v2 侧 table-sort（scenarios/table-sort.ts:16-24 仅
  点击前查触发器，无排序落定断言）、table-render（table-render.ts:11-20 无
  行数自检）、button-mount（button-mount.ts:7-17 无计数自检）、dialog-cycle
  （dialog-cycle.ts:10-26 无 body 挂载/卸载自检）缺后置负载自检，而 legacy
  对应场景均有（legacy/scenarios.js:38-40/92-94/113-116/137-146）。若组件
  静默失效，v2 侧可能空转计时。当前数据下 PERF-01（更慢）结论不受影响，
  但建议补齐以对称加固守卫基线可信度。
- **M2 统计口径**：run.mjs:131 中位数取 `sorted[floor(n/2)]`（n=10 为上中位
  元素，非两中位均值）；run.mjs:132 P95 在 n=10 时等于最大值。两侧与基线
  口径一致、守卫只用中位数，影响有界；table-sort 标准中位数 107.2ms vs
  报告 110.7ms，PERF-01 结论不变。建议在基线报告方法论节注明口径，或改
  标准中位数（属未来改进，非本次阻塞）。
- **M3 安装失败恢复残留缺口**：real-consumer.ts:199-215 安装被终止后仅删锁
  重试、不清理半残 node_modules，400s 预算（:212）对真冷 store 仍可能不足；
  现依赖 Lead clean-consumer-cache 程序性兜底（fix 日志 CLEAN_EXIT=0）。
  建议失败分支清理 node_modules 或一次重试（未来改进）。
- **M4 results/ 格式化脆弱点**：run.mjs:189-194 落盘后 oxfmt 失败仅 warn；
  size-audit.test.ts:205-219 直写 size-audit.json 未经 oxfmt。Lead 加
  gitignore 前 format:check 覆盖这些未跟踪产物，门禁稳定性依赖产物恰好
  符合 oxfmt 风格。评审复跑实测：format:check 843 文件全过（§8.3，run.mjs
  落盘后 oxfmt 生效，size-audit.json 恰好符合风格），脆弱点本次未触发，
  但依赖"恰好符合"的结构性风险仍在，gitignore 落地前保持 minor 定级。

### 信息级备注

- I1：`git diff --check` 的尾随空白/EOF 空行全部位于 gate-logs 原始日志
  （证据逐字归档，保真优先，不构成违规）。
- I2：任务简报"偏差 8 项"与报告实际 9 项的计数差异（§7 备注）。

## 10. 评审结论与建议

**ACCEPTED_WITH_MINOR**。范围合规、冻结零触碰、断言零放松、TDD 证据真实、
PERF-01/OBS 立案材料充分、偏差披露诚实。建议 Lead：

1. 合并后按既定计划为 apps/benchmark/results/ 加 gitignore（消解 M4）。
2. 将 M1（v2 场景自检补齐）/M2（统计口径注明）作为后续小改进派单，不阻塞本次集成。
3. PERF-01 归因与 OBS-03 shiki 体积优化按既有裁决排期 Owner 处理。
4. M3 夹具失败恢复加固可在下个测试基建任务顺带处理。
