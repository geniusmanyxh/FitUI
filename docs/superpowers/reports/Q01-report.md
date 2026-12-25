# Q01 报告 — 基础组件全量 E2E 与迁移对照矩阵

## 一、任务信息

- 分支：`fit2/q01-e2e`（worktree `.worktrees/q01`，base `8e66a7d`）
- 端口：dev 5118 / test 5338 / gallery_test 5348（docs preview 5335）
- 提交链（旧→新）：
  1. `ccedd02` feat(test): 集成宿主与场景 1（Provider 尺寸继承 × 分组禁用传导 × 加载拦截）
  2. `97efae6` feat(test): 场景 2+3 Form×Input/InputNumber/Switch 校验重置与 IME 组合输入
  3. `1afec94` feat(test): 场景 5+6+7 Drawer/Dialog 嵌套焦点与 Dropdown 外部点击
  4. `349e9f0` feat(test): 场景 8-11 Table 分页/Tabs 键盘/Message 生命周期/嵌套主题
  5. `940dbbd` feat(test): globalSetup 一次构建 docs 共享 + 场景 14-15 真实 playground 演示
  6. `d7ebf1e` docs(superpowers): 迁移矩阵 332 条逐条审计 + 43 导出核对 + 差异/缺口清单
  7. `59c0cd8` fix(test): message-lifecycle 宿主下移按钮行避开顶部居中消息遮挡
  8. `89a7eac` fix(test): globalSetup 门控改用 filteredProjects，修复 a11y/visual
     单独运行仍构建 docs（第二轮 a11y 复跑发现，见 §4.3）
- 改动范围：仅 `v2/tests/e2e/**`、`v2/playwright.config.ts`（仅新增 `globalSetup`
  字段，Lead 预批准例外）、本报告与 `Q01-migration-matrix.md`。未触碰组件源码、
  生成器、`internal/testing`、apps/docs、锁文件与视觉基准 PNG。

## 二、迁移矩阵审计结论

详见 `Q01-migration-matrix.md`（332 行逐条 + 43 导出核对表）。

- **332 条旧用例 = 332 全闭环（等价/改名/破坏替代）**：原 315 闭环 + C11 合并后
  本轮落定的 17 条（Select 13 + CodeBlock 4，见 §十与矩阵 §二.33/34）。
- **43 公开导出 = 43 全部映射入 `ui/src/index.ts`**（FitSelect L56、
  FitCodeBlock L16；C11 合并使入口行号漂移，核对表已全量重核）。
- 与任务报告差异清单（矩阵 §三）：C01 无对照表（Q01 自建 22 条映射并补记
  circle/round/link、icon color/spin 移除说明）；C04 用例名为转述非原文（语义一致，
  矩阵以原文为准）；C11 无报告（已消除：合并后 17 条落定）；C05/C02 两处疑点核验为实非差异。
- 缺口闭环：G-1 icon currentColor 继承原无替代测试，Q01 已补
  e2e `gallery.spec.ts:L75-79` 断言闭环；G-2 纯移除能力（button circle/round/link、
  icon spin、divider content）已在矩阵补记；G-3 C11 破坏性变更（select 清空按钮
  悬停显示、code-block lang→language/theme prop 移除）已立案，建议 R01 迁移指南集中披露。

## 三、15 关键场景覆盖表（计划 13.4）

集成 spec 位于 `v2/tests/e2e/integration/`，共享宿主
`fixtures/integration/host.html`（docs-sync 除外，走真实 docs preview + playground）。
浏览器矩阵 3（chromium/firefox/webkit）× 视口 4（1440/1280/768/390）= 12 项目；
14 条集成用例 × 12 = 168 实例（C11 合并后场景 4 接线新增 1 条，见 §十；
§五全量数字为接线前 13 条/156 实例口径的历史证据）。

| 场景 | 计划 13.4               | 覆盖定位                                       | 说明                                                        |
| ---- | ----------------------- | ---------------------------------------------- | ----------------------------------------------------------- |
| 1    | Button 禁用和加载       | integration/button-group.spec.ts:10            | Provider 尺寸继承 × 分组禁用传导 × 加载拦截与恢复           |
| 2    | Input 中文输入法        | integration/form-input.spec.ts:49              | composition 期间不更新 model 不触发校验                     |
| 3    | Form 校验及重置         | integration/form-input.spec.ts:16 / :83 / :156 | 校验触发/失败汇总/clearValidate、resetFields、disabled 传导 |
| 4    | Select 搜索、选择、清空 | integration/form-input.spec.ts:108             | Form×Input×Select 混合联动（C11 合并后接线，见 §十）        |
| 5    | Dialog 焦点循环         | integration/overlay-form.spec.ts:11            | 与场景 6 同 spec 组合覆盖                                   |
| 6    | Drawer 和 Dialog 嵌套   | integration/overlay-form.spec.ts:11            | 焦点圈定/ESC 顶层/滚动锁/焦点还原                           |
| 7    | Dropdown 外部点击关闭   | integration/dropdown-overlay.spec.ts:10        | Dialog 内 Dropdown：外部点击只关菜单、ESC 顶层、command     |
| 8    | Table 排序、选择和分页  | integration/table-pagination.spec.ts:10        | 跨页排序、跨页选择保留、sizes 重算切片                      |
| 9    | Tabs 键盘切换           | integration/tabs-keyboard.spec.ts:10           | 跳过禁用、焦点进出面板、切换保留输入                        |
| 10   | Message 自动销毁        | integration/message-lifecycle.spec.ts:10       | Dialog 确认自动销毁、常驻存活、closeAll、z-index 挂载序     |
| 11   | 暗黑模式及局部主题      | integration/theme-nested.spec.ts:10            | ConfigProvider 嵌套暗色子树/亮色覆盖/Host 与 Dialog 继承    |
| 12   | AI 流式更新             | Q02 范围                                       | 非本任务                                                    |
| 13   | AI 发送与停止           | Q02 范围                                       | 非本任务                                                    |
| 14   | 文档 Props 调试源码同步 | integration/docs-sync.spec.ts:76               | 真实 playground：primaryColor 实时传导/重置/源码/独立打开   |
| 15   | 文档分类隔离            | integration/docs-sync.spec.ts:121              | 基础/AI 侧栏隔离 + 站点暗色同步真实 iframe                  |

已有组件级覆盖的场景做跨组件组合而非重复（如场景 5/6 合并为 Drawer 内 Form +
内层 Dialog 的组合焦点链路）。

## 四、globalSetup 优化与耗时对比

优化内容（`940dbbd`）：

- 新增 `v2/tests/e2e/global-setup.ts`：docs 产物一次构建（spawnSync 显式
  `encoding: 'utf-8'`、检查退出码、注入 LANG/LC_ALL），仅当选中 e2e 项目
  （chromium-/firefox-/webkit- 前缀）时构建；a11y/visual 单独运行跳过
  （门控实现经第二轮自检修正，见 §4.3）。
- `v2/playwright.config.ts` 仅新增 `globalSetup` 字段。
- `docs.spec.ts` 删除 beforeAll 重复构建，改用共享 dist（仅起 preview）。

### 4.1 受控计时对比（本机实测，同机同 worktree 串行）

方法：同一 HEAD 下仅切换 docs 构建策略——「优化前」检出 `349e9f0` 版
`docs.spec.ts` + `playwright.config.ts`（beforeAll 每项目重复 build，无
globalSetup），跑 docs.spec × 12 项目；随后还原 HEAD（globalSetup 一次构建），
同过滤复跑。两侧均 120 用例全绿、无重试，日志
`v2/gate-logs/q01-docs-before.log` / `q01-docs-after.log`。

| 策略                           | docs 构建次数 | 构建耗时      | docs.spec × 12 项目墙钟 | 判决              |
| ------------------------------ | ------------- | ------------- | ----------------------- | ----------------- |
| 优化前（beforeAll 每项目构建） | 12            | 每项目内联    | **10.3m（618s）**       | 120 passed 无重试 |
| 优化后（globalSetup 一次构建） | 1             | 11.7s（实测） | **6.6m（396s）**        | 120 passed 无重试 |

**净节省 222s（3.7m，-36.0%）**，即消除 11 次重复 docs build 的开销。

### 4.2 全量口径

- 全量优化后实测见 §五：**1848 实例（1847 passed + 1 flaky）/ 1.9h**。
  **负载口径注明**：本轮全量与兄弟 worktree D03 全量 e2e、Lead C11 静态链
  **并行执行**，机器高负载（flaky 首跑墙钟被拉长至 45.5m，见 §5.3），
  1.9h 不是空载墙钟，不能与 4A 基线直接同比。
- 优化前全量未在本轮重跑（成本约 1h）；参考 Lead 提供的阶段 4A 基线
  **1692 条 / 59.7m（优化前）**，按 §4.1 受控差值外推：优化消除约 3.7m 重复
  构建开销（本轮全量实例数 1848 = 1692 + 156 集成新增）。**此对照为基线外推
  口径，非本轮同机实测**，以 §4.1 受控对比与 §五实测为准。

### 4.3 门控缺陷发现与修复（第二轮自检闭环，`89a7eac`）

- **发现**：首轮全量 `pnpm test:a11y`（153 passed / 2.5m，证据留存
  `q01-a11y-gatebug.log`）日志头部出现「docs 构建完成，用时 13.9s」——
  a11y 单独运行仍触发 docs 构建，门控未生效。
- **根因（Playwright 1.66 源码实证）**：globalSetup 收到的 `config.projects`
  恒为**全量项目**（不受 `--project` 过滤，runner/index.js `createGlobalSetupTask`
  传入未过滤 FullConfig）；过滤结果挂在公开字段 `config.filteredProjects`
  （types/test.d.ts:2252）。原门控用 `config.projects` 判断，恒命中 e2e 项目。
- **修复**：改用 `config.filteredProjects`（仅 `global-setup.ts`，允许路径内）。
- **双分支定向验证**：a11y 子集单跑日志头「未选中 e2e 项目，跳过 docs 构建」
  （`q01-gate-a11y.log`，1 passed）；e2e 子集单跑正常构建 14.2s
  （`q01-gate-e2e.log`，1 passed）。修复后全量 a11y 复跑 **153 passed（2.1m）**
  且跳过构建（`q01-a11y.log`）。
- **对已消费全量 e2e 证据的影响**：无。全量 e2e 选中全部 12 个 e2e 项目，
  修复前后均触发一次构建，§五判决继续有效。

## 五、全量复跑结果

全量 `pnpm test:e2e`（12 项目全矩阵，日志 `v2/gate-logs/q01-e2e-full.log`）：
**1847 passed / 1 flaky / 0 failed（1.9h）**，globalSetup docs 一次构建 12.9s。
1848 实例 = 既有 1692 + 本轮集成新增 156。负载口径见 §4.2（与 D03 全量 e2e、
Lead C11 静态链并行，非空载墙钟）。唯一 flaky 判决见 §5.3。

### 5.1 首轮集成全量 3 失败：根因与修复（已闭环）

首轮 12 项目集成全量（`v2/gate-logs/q01-integration-all.log`）：
**152 passed / 3 failed / 1 flaky（14.3m）**。3 失败均为
`message-lifecycle.spec.ts:10` 在 chromium/firefox/webkit 的 mobile-390：

- **根因（call log 实证）**：390px 视口下 `.fit-message-host` 顶部居中
  （fixed top:20）的「待办提醒」常驻消息遮挡页首按钮行，第二次点击
  `ig-msg-persistent` 被消息子树拦截指针（Playwright 报
  `<div class="fit-message…> intercepts pointer events`）。桌面/平板视口消息
  宽度不足以覆盖按钮，故仅 mobile-390 三端失败。属**测试宿主布局问题**，
  非组件缺陷（顶部居中消息遮挡页面顶部内容是设计位置行为）。
- **修复（`59c0cd8`，仅宿主布局）**：`fixtures/integration/scenes/message-lifecycle.vue`
  的 `.ig-msg` 场景加 `padding-top: 120px` 下移按钮行，避开消息带（host.html
  零改动）。未改组件源码、未放宽断言。
- **定向复跑取证**：三端 mobile-390 复跑 **3 passed（56.3s）无重试**
  （`v2/gate-logs/q01-msg-fix.log`）。

### 5.2 首轮 1 flaky：根因说明（立案观察，不放宽断言）

`docs-sync.spec.ts:76`（场景 14）webkit-mobile-390 首跑失败、重试通过：

- **根因（trace 网络层实证）**：失败瞬间 5335 vitepress preview 对源码 chunk
  `assets/chunks/basic.BU4rcLp4.js` 返回「Could not connect to server」
  （netstat 见 `::1` IPv6 TIME_WAIT 残留，preview 进程刚被相邻 spec 的
  taskkill /T 结束、端口短暂不稳）。DemoFrame 的 `?raw` 动态 import 失败 →
  进入「源码加载失败 + 重试」错误态（**设计行为**），断言
  `toContainText('FitConfigProvider')` 如实失败；整测试重试后 preview 稳定，
  自愈通过。
- **判决**：非组件缺陷、非断言问题，不放宽断言、不加重试掩盖。立案 **O-2**
  环境观察项（apps/docs preview 服务稳定性，超出 Q01 允许路径），交 Lead
  评估（如 preview 复用/健康检查加固）。矩阵 §四已同步勘误。

### 5.3 全量唯一 flaky：firefox-tablet-768 Card 用例（高负载环境项，立案 O-3）

`c03.spec.ts:11`「Card 点击计数与完整插槽结构」firefox-tablet-768 首跑失败、
重试通过（`q01-e2e-full.log` L954-955）：

- **现场证据**：首跑记录墙钟 **45.5m**（30s 超时用例被拉长到 45 分钟量级，
  说明 worker 进程遭宿主机资源饥饿/挂起，而非页面行为慢）；
  `beforeEach` 的 `page.goto('/')` 30s 超时，且 **context teardown 也超时**
  （日志 L1888/L1899）。当时现场查看 error-context 页面快照为**空**（画廊页
  根本没加载出来）；**该原始 error-context.md 已被后续运行覆盖丢失，无法再
  独立复核此细节**（评审 minor-3），关键日志摘录已归档入库
  `Q01-evidence/O3-flaky-log-excerpt.txt`。同 spec 其余 7 条与重试 #1（6.1s）
  均正常。
- **根因判决**：本轮全量与兄弟 worktree D03 全量 e2e + Lead C11 静态链并行，
  宿主机高负载导致 firefox worker 进程饥饿；与阶段 2 起已知的
  firefox-tablet fixture-host 高负载观察项一致。**非组件缺陷、非断言问题**。
- **定向单跑取证（禁重跑全量，仅单 spec）**：
  `--project=firefox-tablet-768 c03.spec.ts` 单跑 **8 passed（1.0m）无重试**，
  目标用例 5.4s（`v2/gate-logs/q01-c03-flaky.log`）。
- **处置**：不放宽断言、不加重试掩盖；立案 **O-3** 环境观察项交 Lead
  （建议全量矩阵避开兄弟 worktree 并行窗口，或 Lead 串行执行完整矩阵）。

## 六、实现观察项立案（交 Lead，不自修）

- **O-1**：`form-item.vue` `validate(trigger)` 在无匹配 trigger 规则时把
  `internalMessage` 置空，导致 change 触发的错误在 blur 时被清除并引发布局
  位移（预存 C04 行为）。`form-input.spec` 以 `nameInput.blur()` 规避取证；
  建议 Lead 评估是否保留跨 trigger 错误。
- **O-2**：见 §5.2，docs preview 瞬时连接失败致场景 14 一次 flaky。
- **O-3**：见 §5.3，firefox-tablet-768 fixture-host 高负载敏感（阶段 2 起已知
  观察项），并行负载下 worker 进程饥饿致 1 次 flaky；建议全量矩阵串行窗口执行。

## 七、两轮自检证据

- **第一轮（逐提交门禁 + 定向复跑）**：每个提交前 `pnpm lint`、
  `pnpm format:check`、`pnpm typecheck` 全绿；新文件先经
  `pnpm exec oxfmt <绝对路径>`；集成 12 项目全量取证
  `q01-integration-all.log`（152/3/1），失败根因定位后宿主修复 `59c0cd8`，
  三端定向复跑 `q01-msg-fix.log`（3 passed 无重试）。
- **第二轮（全量判决 + 门禁复核）**：受控计时 `q01-docs-before.log` /
  `q01-docs-after.log`；全量 `pnpm test:e2e` 落盘 `q01-e2e-full.log`；
  `pnpm test:a11y` 复跑落盘 `q01-a11y.log`（验证 globalSetup 门控跳过日志）；
  最终门禁复核落盘 `q01-gates.log`。所有日志位于 `v2/gate-logs/`
  （gitignore，不入库），判决数字见 §四/§五。

第二轮实测判决（全部已消费磁盘日志，无遗留后台进程）：

| 项目                                     | 结果                          | 日志（v2/gate-logs/）                             |
| ---------------------------------------- | ----------------------------- | ------------------------------------------------- |
| 全量 pnpm test:e2e（12 项目）            | 1847 passed / 1 flaky（1.9h） | q01-e2e-full.log                                  |
| flaky 定向单跑（firefox-tablet-768 c03） | 8 passed（1.0m）无重试        | q01-c03-flaky.log                                 |
| docs 受控计时 优化前                     | 120 passed（10.3m）           | q01-docs-before.log                               |
| docs 受控计时 优化后                     | 120 passed（6.6m）            | q01-docs-after.log                                |
| 全量 pnpm test:a11y（修复后）            | 153 passed（2.1m）跳过 build  | q01-a11y.log（首轮缺陷证据 q01-a11y-gatebug.log） |
| 门控双分支定向验证                       | a11y 跳过 / e2e 构建 14.2s    | q01-gate-a11y.log / q01-gate-e2e.log              |
| lint / format:check / typecheck          | 全绿（exit 0）                | q01-gates.log                                     |

第二轮自检发现并闭环 1 项缺陷：globalSetup 门控失效（§4.3，`89a7eac`），
修复后 a11y 全量复跑与双分支验证均绿；全量 e2e 证据不受影响（§4.3 末条）。

## 八、留待项清单（供 Lead / R01）

1. ~~待 C11~~ **已闭环（§十）**：Select 13 + CodeBlock 4 = 17 条已复核落定；
   场景 4 Form×Input×Select 集成已接线（form-input.spec.ts:108）。
2. **O-1**：form-item 跨 trigger 错误清除行为，Lead 判决是否修复。
3. **O-2**：apps/docs preview（5335）稳定性加固，Lead 评估。
4. **O-3**：firefox-tablet-768 高负载敏感（阶段 2 起已知），完整矩阵建议
   Lead 串行窗口执行，避免兄弟 worktree 并行负载。
5. **G-2 / G-3 / 破坏性变更披露**：button circle/round/link、icon spin、
   divider content 纯移除 + C11 select 清空按钮悬停显示、code-block
   lang→language/theme prop 移除 + 矩阵各「破坏替代」条目，R01 迁移指南集中披露。
6. **全量矩阵重跑**：本轮为定向复跑（chromium-desktop-1440）；C11 合并 +
   场景 4 接线后的 12 项目全量（含新增 c11.spec 与集成第 14 条）建议 Lead
   串行窗口执行（结合 O-3）。

## 九、评审修复（独立评审 ACCEPTED，major 0 / minor 3，逐条处置）

评审报告：`Q01-review.md`（`551b62e`）。3 条 minor 均为文档/证据留存级，
本轮纯文档改动，未触碰任何测试代码/配置/锁文件/视觉基准，无需重跑测试套件。

1. **minor-1 矩阵/报告 gallery.spec 行号漂移——已勘误**。实测
   `v2/tests/e2e/components/gallery.spec.ts`：icon currentColor 断言
   （`fill==color`）在 **L75-79**（L74 为注释），「尺寸档位与分组继承」test 在
   **L90**（L83 实为 aria-label 断言）。修正 5 处引用：
   矩阵 §二.1#2（L73→L75-79）、§二.2#12（L83→L90）、§三差异清单#1
   （L73→L75-79）、§四 G-1（L73→L75-79）；本报告 §二（L73→L75-79）。
   顺手抽查矩阵 button.test.ts 全部引用行号（L17/L29/L34/L38/L45/L54/L63/L83）
   实测无漂移；评审已逐一实测的集成 spec 行号（§三覆盖表）无需改动。
2. **minor-2 §5.1 修复位置表述失准——已勘误**。`git show 59c0cd8 --stat`
   实证改动文件仅 `fixtures/integration/scenes/message-lifecycle.vue`
   （4 行插入：注释 + `padding-top: 120px`），host.html 零改动。§5.1 已改为
   正确文件路径并注明 host.html 零改动。
3. **minor-3 flaky error-context 产物未留存——已归档现有证据并如实注明**。
   核查 `v2/test-results/` 仅剩 `.last-run.json`（后续运行覆盖），原始
   error-context.md 确认丢失、不可恢复。已将仍存在的日志证据链按原文行号
   切片归档入库：`Q01-evidence/O3-flaky-log-excerpt.txt`
   （q01-e2e-full.log L954-955 首跑 45.5m/retry 6.1s、L1886-1905
   beforeEach goto 超时 + teardown 超时 + Error Context 路径、
   q01-c03-flaky.log 全文定向 8 passed/1.0m 无重试；Node 显式 UTF-8 读写，
   原文未改动）。§5.3 已注明「快照为空」细节源自当时现场查看、原始产物丢失
   无法独立复核。**流程改进采纳**：今后 flaky 判决的关键 test-results 产物
   随 gate-logs 取证时立即复制到报告附件目录（gate-logs 本身被 gitignore）。

留待项不变：待 C11 17 条复核与场景 4 Form×Input×Select 缺口本轮不做，
Lead 合并 C11 后 resume 补完（见 §八）。→ **已于 §十补完。**

## 十、C11 合并后补完（17 条矩阵落定 + 场景 4 接线）

前提：Lead 已将 fit2/integration（含 C11）合入本分支（merge `829c518`，
零冲突），画廊 app.vue 已正式接线 C11 分片（`f4160ac`，本轮未再改动）。

### 10.1 Select/CodeBlock 17 条复核落定（矩阵 §二.33/34）

对照旧源码单测（`FSelect/__tests__/select.test.ts:L26-213`、
`FCodeBlock/__tests__/codeblock.test.ts:L36-101`）与新源码
（`v2/packages/ui/src/select/`、`code-block/`，含 666 行 select 单测、
code-block 单测与 e2e c11.spec.ts）逐条落定：

- **Select 13 条**：等价 10（#2/3/5/7/8/9/10/11/12/13，旧 vm 内部方法驱动→
  新真实 DOM 点击/键盘/焦点事件，断言增强）+ 改名 2（#1 medium→md、
  #4 small/large→sm/lg）+ 破坏替代 1（#6 清空按钮常驻→悬停显示，
  旧 index.vue:L186 showClear 无 hover 条件实证）。
- **CodeBlock 4 条**：等价 1（#1 类名 BEM 化）+ 改名 1（#3 lang→language）+
  破坏替代 2（#2/#4 theme prop 移除→祖先 data-fit-theme 环境主题驱动）。
- **无假等价/漏行**：新 select 单测自带「旧用例 N 对照」标注 13 处逐一核对；
  code-block 高亮由 shiki mock 改为自研 tokenizer 真实断言（强于旧）。
- **导出核对表全量重核**：C11 合并使 `ui/src/index.ts` 行号漂移
  （code-block/select 各插入 2 行），43 行全部按当前 HEAD 实测更新
  （FitSelect L56、FitCodeBlock L16，43/43 ✓）。
- 破坏性变更立案 **G-3**（矩阵 §四）供 R01 迁移指南披露。

### 10.2 场景 4 Form×Input×Select 缺口判决与接线

**缺口核实**：C11 自带 c11.spec.ts:148（Select 搜索/IME，单组件级）与
c11.spec.ts:243（Form×Select 双组件联动：change 校验/错误传导/hidden input）
已覆盖场景 4 的单组件行为与最简表单联动；但 **Form×Input×Select 混合表单**
（多控件失败汇总、Select 参与 resetFields 快照、Form disabled 向 Select
传导）仍无覆盖——Q01 集成场景 form-input 原判缺口成立，补 Select 部分，
不重复 C11 已覆盖的单组件搜索/IME 用例。

**接线改动**（仅 tests/e2e，允许路径内）：

- `fixtures/integration/scenes/form-input.vue`：新增城市 FitSelect
  （filterable+clearable，model.city 初始 'bj'，required change 规则）与
  `ig-form-city-state` 状态输出；既有三控件与 `ig-form-state` 断言口径不变。
- `integration/form-input.spec.ts:108` 新增「场景 4」用例：搜索过滤选上海→
  清空触发 required 错误+aria-invalid→混合整表校验失败→重选广州整表通过→
  resetFields 回快照 bj→Form disabled 传导 Select 禁用/恢复。
  沿用 O-1 的 blur 规避模式（点击动作按钮前先 blur）。

### 10.3 定向复跑证据（本轮实测，串行，端口 5118/5338/5348 跑前跑后均无 LISTENING）

命令（v2/ 内）：`FIT_PLAYGROUND_PORT=5118 FIT_TEST_PORT=5338
FIT_GALLERY_TEST_PORT=5348 pnpm --filter @fit-internal/testing exec playwright
test --config=../../playwright.config.ts --project=chromium-desktop-1440
../../tests/e2e/integration/form-input.spec.ts ../../tests/e2e/components/c11.spec.ts
../../tests/e2e/components/gallery.spec.ts`

- **24 passed（57.6s）无重试**：form-input 5（含新场景 4 用例 1.3s）+
  c11 11（含画廊分片）+ gallery 8。日志 `v2/gate-logs/q01-c11-recheck.log`
  （globalSetup docs 一次构建 17.1s）。
- gallery.spec 8 条全绿确认 C11 画廊接线未影响既有画廊断言
  （L75-79/L90 引用行号本轮实测仍准确）。
- 门禁：`pnpm lint && pnpm format:check && pnpm typecheck` 全绿（见 §十提交）。
- 未触碰：锁文件/根配置/internal/testing/playwright.config.ts/组件源码/
  app.vue/视觉基准；无断言放宽、无快照更新。12 项目全量重跑留待 Lead
  串行窗口（§八第 6 条）。

状态：**READY_FOR_REVIEW**（评审 ACCEPTED + minor 3/3 处置 + C11 后补完成：
332/332 闭环、43/43 导出映射、场景 4 接线 24 passed；最终 SHA 见本报告提交）。
