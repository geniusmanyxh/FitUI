# Q02 独立评审报告 — AI 交互 / 流式 / Markdown 专项测试

## 判决：ACCEPTED

- 评审对象：分支 `fit2/q02-ai-test`，worktree `.worktrees/q02`
- 评审范围：`git diff c062eb9..3fe78ab`（19 文件 +1435，全新增）
- 提交链：`c8ddb39`（e2e）→ `0ea567d`（a11y）→ `2711789`（treeshake）→ `3fe78ab`（报告+日志）
- 评审方式：全新独立评审，无共享上下文；以磁盘实际 diff 与实际复跑为准，逐条核实开发自报。
- 结论：6 项交付与计划 13.4 场景 12/13、13.6、13.8 行 6/7 覆盖映射真实成立；断言强度经专项审查站得住；
  冻结文件零触碰、allowed_paths 无越界；独立复跑全绿。**无 major 问题**，4 条 minor/观察项可留待。

## 一、独立复跑结果（实际执行，非采信自报）

环境：worktree 根执行 git，`v2/` 内执行 pnpm；浏览器测试沙箱外、同 worktree 严格串行；
跑前/跑后 `netstat` 确认 5365/5375 无 LISTENING；过滤参数用路径片段 `e2e/ai/`、`accessibility/ai/`（非短名）。

| 门禁          | 命令                                                                                                                                                                                                                     | 结果                                      | 日志                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- | --------------------------------------- |
| lint          | `pnpm lint`                                                                                                                                                                                                              | 0 warnings / 0 errors（646 文件）         | `v2/gate-logs/q02-review-static.log`    |
| format:check  | `pnpm format:check`                                                                                                                                                                                                      | 798 文件全部符合                          | 同上                                    |
| typecheck     | `pnpm typecheck`                                                                                                                                                                                                         | vue-tsc 0 errors                          | 同上                                    |
| treeshake     | `pnpm test:treeshake`                                                                                                                                                                                                    | 2 文件 / **11 passed**（274.45s）         | `v2/gate-logs/q02-review-treeshake.log` |
| e2e ai 全矩阵 | `FIT_TEST_PORT=5365 FIT_GALLERY_TEST_PORT=5375 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts '--project=chromium-*' '--project=firefox-*' '--project=webkit-*' 'e2e/ai/'` | **156 passed**（8.2m，13 用例 × 12 项目） | `v2/gate-logs/q02-review-e2e-ai.log`    |
| a11y ai       | 同 env，`--project=a11y-chromium 'accessibility/ai/'`                                                                                                                                                                    | **5 passed**（23.8s）                     | `v2/gate-logs/q02-review-a11y-ai.log`   |

- e2e 启动日志确认 `Running 156 tests using 1 worker`——过滤器精确命中 AI 子集，未误跑全量。
- treeshake 未与 test:package 并行；本次复跑因重打包致 tgz 哈希变化触发**全新安装**，场景 A 实测
  211622ms（约 212s），独立佐证了偏差③放宽 install 预算的必要性（旧 200s 预算必然超时）。
- 跑后复查 5365/5375 无 LISTENING 残留；tracked 工作区干净（`git diff --stat` 为空）。

## 二、第一轮：需求符合性

### 2.1 任务卡 6 项交付逐项对照（真实成立）

| 交付            | 文件（用例数）                                 | 核实结论                                                                                                                                                               |
| --------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 流式全链路    | `v2/tests/e2e/ai/streaming.spec.ts`（5）       | 发送→pending→逐段增量→completed；停止内容保留+cancelled；错误保留前 3 段+重试恢复；pending 取消空内容；卸载 abort 计时器归零。全覆盖                                   |
| 2 交互          | `v2/tests/e2e/ai/interaction.spec.ts`（5）     | Enter/Shift+Enter；IME composition 双守卫；上滚暂停→新消息→回底恢复；暗色长文+300 字符宽代码块容器内滚动页面零溢出（含 mobile-390）；暗色全链路+明暗 computed 配色差异 |
| 3 Markdown 安全 | `v2/tests/e2e/ai/markdown-safety.spec.ts`（3） | 原始 HTML 转义（script/img/事件属性零节点+点击不触发）；javascript:/data: 拒绝渲染+外链 rel/target；纯文本零 shiki 请求/代码块按需 dynamic import 并高亮               |
| 4 无障碍        | `v2/tests/accessibility/ai/ai.spec.ts`（5）    | full-chat 动态四态×明暗 axe 零 serious/critical；live region（role=log+aria-live=polite+tabindex）；sender 可访问名；prompts 键盘可达；画廊 AI 分片明暗                |
| 5 隔离树摇      | `v2/tests/treeshake/ai-isolation.test.ts`（3） | 清单（AI deps 具体版本/Core 零运行时依赖/exports 全指 dist）；场景 A 仅 FitButton 零 AI/Markdown/Shiki；场景 B 仅 Bubble 含 markdown 不含其余 AI/Core，shiki 仅异步    |
| 6 矩阵+报告     | 12 项目 × 13 = 156；`Q02-report.md` 覆盖对照表 | 3 浏览器 × 4 视口矩阵沿用既有 config（未改）；报告含覆盖表与两轮自检                                                                                                   |

### 2.2 计划覆盖映射核实

- **13.4 场景 12（AI 流式更新）** → `streaming.spec.ts`：增量粒度（每 60ms 精确累积文本）、稳定 key DOM 身份、
  停止/取消/错误/卸载四路径内容保留语义与计时器生命周期。真实成立。
- **13.4 场景 13（AI 发送与停止）** → `interaction.spec.ts`：发送/换行/IME、跟随状态机、溢出、暗色。真实成立。
- **13.6（无障碍）** → `accessibility/ai/ai.spec.ts`：动态态 axe + live region 语义 + 键盘可达 + 画廊分片。真实成立。
- **13.8 行 6（仅 Core 无 AI/Markdown/Shiki）** → `ai-isolation.test.ts` 场景 A；**行 7（AI Bubble 不引完整 AI 库）**
  → 场景 B + 清单用例。基于真实 tarball 独立消费项目（`--ignore-workspace` + file: tgz + 真实 vite build），
  符合 13.8「禁仅凭源码别名判断」要求。真实成立。

### 2.3 断言强度专项审查（五个重点）

1. **clock 定格 + 精确累积文本是否真证明逐段渲染**：是。`openFullChat` 装 clock 后 `pauseAt` 定格，
   `runFor(400)` 断言末条内容**恰为** `CHUNK_TEXTS[0]='你好'`（`streaming.spec.ts:20-22`）——若组件一次性输出
   最终文本，此断言立即失败；随后每 `runFor(60)` 断言精确中间累积态（`:31-34`）。对照演示源码
   `chat/examples/full-chat.vue:50-62` 时间线（t400 首段、每 60ms 一段、t760 completed）逐字吻合。**非最终文本断言**。
2. **悬空计时器断言是否可被假通过**：有阳性对照防护。卸载用例先断言 streaming 期 `dangling.length > 0`
   （`streaming.spec.ts:120`）证明追踪器确实捕获演示计时器，再断言卸载后归零；五路径共用同一 `openFullChat`
   包装机制（`helpers.ts:49-72`），机制有效性由阳性对照背书。追踪器仅包装 setTimeout/clearTimeout（见 minor-1）。
3. **shiki network 断言口径**：`url().includes('shiki')`（`markdown-safety.spec.ts:65-66`），同一用例内
   纯文本断言 `toHaveLength(0)`、代码块后断言 `length > 0`（`:78,97`）构成阳性对照，证明该口径在 vite dev
   依赖命名下确实能捕获 shiki 请求，排除「恒零假通过」。口径成立（见 minor-2）。
4. **axe 冻结流 freezeStreamAndResume 是否掩盖真实违规**：不掩盖。冻结发生在 t460 流式中段
   （`ai.spec.ts:22-24`），此时 DOM 为**真实 streaming 快照**（光标可见、role=status「正在生成…」、is-streaming 类均在），
   `freezeStreamAndResume`（`helpers.ts:99-106`）仅 clear 悬空 delay 计时器使生成器悬停、再 `clock.resume()`
   供 axe 内部计时器运行；并未移除任何流式专属 DOM/语义。abort 监听仍在，停止按钮仍可进入 cancelled 并被再次扫描
   （`ai.spec.ts:29-31`）。冻结只是稳定快照，被测 DOM 真实，结论可信。
5. **treeshake 双向断言与 entry/async 划分正确性**：正确。entry = index.html 直接 src/href 引用集合，
   async = 其余（`ai-isolation.test.ts:196-206`，与既有 matrix 同口径）。场景 B 双向：`entryJs.not.toContain('codeToHast')`
   - `asyncJs.toContain('codeToHast')` + `js.toContain('codeToHast')`（`:302-304`）；场景 A 全量 JS/CSS 零标记 +
     正向 fit-button 存在（`:250-257`）；场景 B 其余 AI/Core 类名 JS+CSS 双零残留（`:281-300`）。划分与双向口径成立。

### 2.4 allowed_paths 越界与冻结文件零触碰复核

- `git diff --stat c062eb9..3fe78ab` 仅 19 文件：`tests/e2e/ai/`（4）、`tests/accessibility/ai/`（1）、
  `tests/treeshake/ai-isolation.test.ts`（1）、`Q02-report.md`（1）、`v2/gate-logs/q02-*.log`（12）。
  前 7 项均在任务卡 allowed_paths 内；gate-logs 属 AGENTS §7 证据归档例外（本任务产生、`git add -f`）。
- 冻结路径 pathspec diff 为空：`git diff c062eb9..3fe78ab -- v2/packages v2/internal v2/playwright.config.ts
  pnpm-lock.yaml v2/pnpm-lock.yaml pnpm-workspace.yaml v2/package.json v2/tests/e2e/components
  v2/tests/treeshake/matrix.test.ts v2/tests/package` → 无输出。_*锁文件 / playwright.config / v2/packages /
  v2/internal / 既有 a0* spec / 既有 matrix.test.ts / tests/package 夹具零触碰_*。
- 「互补不重复」核实：a01（markdown 单组件安全/懒加载）、a02（Sender 单组件 Enter/IME）、a03（full-chat 状态序列
  +静态 axe）与既有 matrix（build-probe 夹具 8 场景）均原样未改；Q02 聚焦增量粒度/DOM 身份/计时器生命周期/
  组合链路交互/动态态 axe/真实包隔离，断言口径不重复。声明属实。

## 三、第二轮：工程质量 + 偏差定性

### 3.1 工程质量

- 可读性：中文注释清晰标注计划场景映射、时间线来源与 A03 教训沿用；命名/风格与既有 spec 一致。
- 复用：复用 `tests/package/consumer`（runInConsumer/readPackedManifest）与 `helpers`（readUtf8/runCli/v2Root）；
  `collect/buildScenario/BuildOutput` 与 matrix.test.ts 形式重复，但抽取共享需改 matrix 或 tests/package（越界），
  故在新文件内自包含是合规取舍，非过度工程。
- Windows 兼容：spawnSync `shell:true` 解析 pnpm；fs 读写显式 'utf-8'；env 统一 LANG/LC_ALL=en_US.UTF-8；
  join/resolve 跨平台；端口先查后用、沙箱外串行。符合 AGENTS §九与用户规则。

### 3.2 四处偏差逐条定性（均可接受）

| #   | 偏差                                  | 定性                                                                                                                                                                                                    | 证据                                                                                        |
| --- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| ①   | markdown-safety 代码块定位 `.nth(-2)` | **可接受**。full-chat 末条为助手纯文本回复，js 代码块在倒数第二条 user 气泡，`.nth(-2)` 正确（初版 `.last()` 误定位已修正）                                                                             | `markdown-safety.spec.ts:84-88`；full-chat 消息序列 greeting/user/assistant                 |
| ②   | 冻结流 `[...pending]` 改 Set 直接迭代 | **可接受**。Set 迭代中删除当前元素为 ECMAScript 规范安全操作，clearTimeout 包装仅 delete 不 add，语义等价；唯一消费方 a11y 复验 5/5                                                                     | `helpers.ts:102-103`                                                                        |
| ③   | install 预算 400s / 用例 timeout 480s | **可接受且仅限新增文件**。Windows shiki 语法文件硬链接落盘慢，首跑两场景 200s 超时（dev 日志）；本次独立复跑全新安装场景 A 实测 212s 再次佐证。既有 consumer.ts(200s)/matrix(默认 240s)/vitest 配置未动 | `ai-isolation.test.ts:165,234,258,305`；`q02-treeshake-dev.log`；`q02-review-treeshake.log` |
| ④   | catalog: 替换为具体版本断言           | **可接受（非偏差，落实待验证项）**。pnpm pack 将 `markdown-it: catalog:`/`shiki: catalog:` 替换为 15.2.1/4.8.2 落入 tarball 清单，用例按具体版本断言                                                    | `ai-isolation.test.ts:216-218`                                                              |

### 3.3 §7 证据归档合规定性

- `v2/gate-logs/q02-*.log`（含 dev 调通过程日志与正式日志）均本任务产生，经 `git add -f` 入库；未改/未删他人证据
  （目录内 a03/q01/d04 等他人日志原样）。符合 §7 例外（D03/Q01/D04/A03 先例）。**合规**。
- `git diff --check` 对原始 dev 日志报尾随空白/EOF 空行（Playwright/vitest 逐字输出所致）；既有
  `a03-e2e-attempt2.log` 同样存在尾随空白（先例一致）。证据以逐字完整为先，装饰性空白不构成问题（见 minor-3）。

## 四、问题清单

### Major（必须修）

无。

### Minor / 观察项（可留待，不阻塞合并）

1. **计时器追踪器仅覆盖 setTimeout/clearTimeout**（`helpers.ts:55-71`）：未包装 setInterval/requestAnimationFrame。
   当前 full-chat 演示仅用 setTimeout（`full-chat.vue:37`），口径充分；若未来演示改用其他计时器 API，泄漏可能漏检。
   建议后续按需扩展追踪面。
2. **shiki 网络断言依赖 URL 子串 'shiki'**（`markdown-safety.spec.ts:65-66`）：依赖 vite dev 依赖优化命名含包名；
   同用例阳性对照已排除恒零假通过，当前稳健；若构建/命名策略变化需同步口径。
3. **原始 gate-logs 尾随空白/EOF 空行**（`q02-interaction-safety-dev.log`、`q02-treeshake*.log`、`q02-typecheck.log`）：
   `git diff --check` 告警，但与既有 a03 日志先例一致，属逐字证据，无需处理。
4. **ai-mock.ts（D04）未被直接消费**：确定性 chunk 断言针对 full-chat 内联模拟流时间线（ADR-006 §4 强制示例内联、
   禁 import playground 内部文件），ai-mock 的单测归属 D04。覆盖意图（确定性逐段断言）已达成，仅记录口径来源。

## 五、复核命令留痕

```text
git rev-parse HEAD                                   # 3fe78ab0e574a634fd98077bdbc7310d8d768415
git diff --stat c062eb9..3fe78ab                     # 19 files +1435
git diff c062eb9..3fe78ab -- <冻结路径>              # 空
netstat -ano | grep LISTENING | grep -E ':5365|:5375'  # 跑前/跑后均无
# v2/ 内：
pnpm lint && pnpm format:check && pnpm typecheck     # 全绿
pnpm test:treeshake                                  # 11 passed
FIT_TEST_PORT=5365 FIT_GALLERY_TEST_PORT=5375 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts '--project=chromium-*' '--project=firefox-*' '--project=webkit-*' 'e2e/ai/'   # 156 passed
FIT_TEST_PORT=5365 FIT_GALLERY_TEST_PORT=5375 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts '--project=a11y-chromium' 'accessibility/ai/'   # 5 passed
```

评审日志：`v2/gate-logs/q02-review-static.log`、`q02-review-treeshake.log`、`q02-review-e2e-ai.log`、`q02-review-a11y-ai.log`（按 §7 `git add -f` 入库）。
