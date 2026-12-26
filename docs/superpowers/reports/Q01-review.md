# Q01 独立评审报告 — 全量 E2E / 迁移矩阵 / globalSetup 优化

- 评审对象：分支 `fit2/q01-e2e`（worktree `.worktrees/q01`），base `8e66a7d` → tip `7121f3d`（9 提交）
- 评审方式：独立评审代理（与开发代理无关），两轮评审（需求符合性 + 工程质量），
  逐文件消费 `git diff 8e66a7d..HEAD`，对照主工作区旧源码（只读）与磁盘日志实证，
  定向复跑抽查（禁全量，未触碰任何视觉基准）。
- 评审依据：`tasks/Q01.md`、根 AGENTS.md、ADR-001~005（含 ADR-003 §7 公共文件纪律）、
  计划 13.4/13.5、`specs/migration-inventory.md`（332 条基线）、各 C0\* 报告。

## 最终判决：**ACCEPTED**

问题计数：**major 0 / minor 3**（另附 1 条观察项，不计缺陷）。
minor 均为文档表述/证据留存瑕疵，不影响交付实质与判决数字，可随后续提交顺手勘误，不阻塞合并。

---

## 一、第一轮：需求符合性（对照任务卡逐项）

| 任务卡交付项                                                                              | 结论 | 实证                                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. 迁移矩阵 332 行逐条 + 43 导出核对 + 差异清单 + 缺口立案                                | ✓    | 见 §三矩阵审计；332=315 闭环+17 待 C11 统计与基线逐组件一致；43 导出核对表全量核对通过                                                                                                                        |
| 2. 集成场景 e2e（1-11、14-15，跨组件组合，3 浏览器 × 4 视口）                             | ✓    | 10 个 spec / 13 条用例 × 12 项目 = 156 实例（数目实测核对）；场景 4 留待 C11 标注清晰；全部为跨组件组合而非组件级重复（见 §四）                                                                               |
| 3. globalSetup 优化（UTF-8 / 退出码 / config 仅加字段 / docs.spec 删重复构建 / 耗时对比） | ✓    | 见 §五；受控计时 10.3m→6.6m（-36%）日志实证；外推口径已诚实标注                                                                                                                                               |
| 4. 全量复跑（e2e 全矩阵绿含 flaky 根因；a11y 不受影响）                                   | ✓    | q01-e2e-full.log：1847 passed / 1 flaky / 0 failed（1.9h）；flaky 根因证据链成立（§六）；q01-a11y.log：153 passed（2.1m）且跳过 docs 构建                                                                     |
| 5. 报告（矩阵结论 / 15 场景表 / 耗时 / 两轮自检 / 缺口汇总）                              | ✓    | Q01-report.md 各节与磁盘日志逐项对上；留待项清单完整（待 C11 17 条、O-1~O-3、G-2 披露）                                                                                                                       |
| 约束：allowed_paths / 禁改组件源码 / internal/testing / 锁文件 / 视觉基准                 | ✓    | diff 仅 `v2/tests/e2e/**`、`v2/playwright.config.ts`（仅 globalSetup 字段，预批准例外）、两份报告；`git diff 8e66a7d..HEAD -- v2/internal v2/pnpm-lock.yaml v2/package.json pnpm-lock.yaml package.json` 为空 |
| 约束：计划 13.5 禁批量更新快照 / 放宽断言                                                 | ✓    | diff 全文检索无 `skip/fixme/retries` 改动、无 `toHaveScreenshot`/快照文件改动、无既有断言弱化（详见 §四.3）                                                                                                   |

15 场景覆盖表核对：场景 1-11、14-15 的 spec 定位行号逐一实测正确
（button-group:10、form-input:15/48/82/107、overlay-form:11、dropdown-overlay:10、
table-pagination:10、tabs-keyboard:10、message-lifecycle:10、theme-nested:10、
docs-sync:76/121）；场景 4 在报告表格、form-input.spec.ts:L7 注释、form-input.vue
场景注释三处一致标注「留待 C11 合并后接线」，接线点（form-input 场景 + spec）明确，
Lead 合并 C11 后可据此 resume；场景 12/13 属 Q02 范围标注正确。

## 二、第一轮结论

任务卡五项交付全部达成，约束无违例。开发自报数字与磁盘日志全部一致，无虚报。

---

## 三、矩阵审计质量（核心抽查）

### 3.1 总量与结构核对

- 逐组件条数与 `specs/migration-inventory.md` 完全一致：
  22(C01)+42(C02)+34(C03)+48(C04，form 18+5)+57(C05)+19(C06)+17(C07)+19(C08)+37(C09)+20(C10)+17(C11)=332；
  315 闭环 + 17 待 C11（Select 13 + CodeBlock 4）算术成立。
- 旧 form.test.ts / form-item.test.ts 实测 `test(` 计数 18 / 5，与矩阵 §二.15 拆分一致。
- 43 导出核对表：旧 `packages/fit-ui/src/components.ts` 实数 43 个导出 ✓；
  新 `v2/packages/ui/src/index.ts` 全部 41 个映射行号逐一核对正确（FitButton L10、
  FitIcon L30、FitDialog L18、FitTooltip L66 等）；FitSelect/FitCodeBlock 确不在入口 ✓；
  新增导出清单（FitConfigProvider/FitMenuItem/FitSubMenu/宿主/use\*/vLoading/registerIcons 等）与入口一致 ✓。

### 3.2 抽查表（16 行，覆盖 12 个组件 + 破坏性变更行 + 待复核行）

旧源码路径省略前缀 `H:\MyCodeSpace\FitUI\packages\fit-ui\src\`；
新单测路径省略前缀 `v2/packages/ui/src/`。

| 矩阵行                                                                             | 旧用例原文实证                                                                      | 新定位实证                                                                                   | 判决                                                  |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| §二.1#1 icon「renders icon class」                                                 | FIcon/icon.test.ts:L6，断言 `<i>` 存在                                              | icon.test.ts:L90 svg 渲染 + L123 注册表解析                                                  | ✓ 破坏替代成立（字符串名→对象/注册表，i→svg）         |
| §二.1#2 icon「color prop sets color style」                                        | 旧 L13-18，断言 style 含 color:                                                     | e2e gallery.spec.ts **L75-79**（fill==color）+ icon/style/index.css:L10 `fill: currentColor` | ✓ 等价替代成立；**矩阵写 L73 有 2 行漂移（minor-1）** |
| §二.1#3 icon「spin prop adds spin class」                                          | 旧 L20-25，f-icon--spin                                                             | 新 icon 包无 spin 能力（实测检索）                                                           | ✓ 纯移除说明成立                                      |
| §二.2#5 button「circle prop」                                                      | FButton/button.test.ts:L39，f-button--circle                                        | 新 button 无 circle prop（types.ts/vue 实测检索，仅 spinner svg circle 元素）                | ✓ 纯移除成立                                          |
| §二.2#8 button「nativeType prop」                                                  | 旧 L62-68，type=submit                                                              | button.test.ts:L17 默认 button + L29-34 type=submit                                          | ✓ 改名映射成立                                        |
| §二.4#9 tag「color prop sets custom color」                                        | FTag/tag.test.ts:L80-86，背景色断言                                                 | tag.test.ts:L149-155 customColor 背景+边框                                                   | ✓ 改名成立                                            |
| §二.7#5 progress「stroke width」                                                   | —                                                                                   | progress.test.ts:L139-142 strokeWidth=10→track stroke-width                                  | ✓ 差异清单#4「核验为实」成立                          |
| §二.7#10 progress「custom background color」                                       | FProgress/index.vue:L123 默认 `#e5e7eb`；旧测试 L83-89                              | progress.test.ts:L114-122 backgroundColor 线形/环形                                          | ✓ 破坏替代（默认色改 token）说明有据                  |
| §二.15#7 form「resetFields method」                                                | FForm/form.test.ts:L86-95，`expect(model.name).toBeUndefined()`（删除键）           | form.test.ts:L109-125 恢复快照（John/25/email 全保留）+清错误                                | ✓ 破坏替代实证成立，非假等价                          |
| §二.16#24 input「aria-describedby」                                                | FInput/input.test.ts:L245-250，prop 确为小写 `describedby`                          | 矩阵映射 describedBy（camelCase）                                                            | ✓ 差异清单#4 核验为实                                 |
| §二.19#1 modal「should emit update:modelValue event when close button is clicked」 | FModal/modal.test.ts:L10（3 条名逐字一致）                                          | dialog.test.ts:L78-87 update:open false + close(close-button)                                | ✓ 破坏替代成立                                        |
| §二.26#6 message「does not auto close when duration is 'notime'」                  | FMessage/message.test.ts:L83-101，duration:'notime'                                 | message.test.ts:L114-124 duration=0 + 60s 假计时器仍存活                                     | ✓ 破坏替代成立                                        |
| §二.28#21 table「expose methods」                                                  | FTable/table.test.ts:L282-292，仅 typeof 函数存在                                   | table.test.ts:L304-330 行为级 sort/clearSort/选择系列断言                                    | ✓ 替代强于旧用例；「expose sort 不 emit」取舍标注合理 |
| §二.11#2 result「status variants」                                                 | FResult/result.test.ts:L14-24（error 类）；Result.ts:L3 含 '404'\|'500'             | result.test.ts:L21-29 danger + L31 warning/info                                              | ✓ error→danger、404/500 移除说明有据                  |
| §二.31 tabs 全 8 条                                                                | FTabs/tabs.test.ts:L6-142 用例名逐字一致（activeKey/tabClick/without keys 等）      | tabs.test.ts L25/37/49/61/76/86/92/110（抽查定位存在）                                       | ✓ 改名/破坏替代映射一致                               |
| §二.33#1-13 select（待 C11 行）                                                    | FSelect/select.test.ts:L26-202，13 条用例名与矩阵**逐字一致**（含 filterable:L104） | FitSelect 不在 ui/src/index.ts，标「待 C11 合并复核」                                        | ✓ 待复核行基线准确，接线后可逐条复核                  |

抽查结论：**无假等价、无漏行、无错映射**。破坏性变更行（resetFields 删键→快照、
notime→duration=0、error→danger、icon/button 纯移除）均对照旧断言原文实证成立。

### 3.3 与各 C0\* 报告交叉一致性

- C01-report.md 确无迁移对照表（实测检索无对照章节），矩阵自建 22 条并补记
  circle/round/link/spin 移除说明——差异清单#1 成立。
- C04-report.md L58/61/63/64 确用转述名「renders checkbox / emits change on click /
  keyboard enter / accessibility role/aria-checked」，旧原文实为「should render
  correctly」等——差异清单#2 成立，语义一致无覆盖缺口。
- C05 describedby、C02 strokeWidth 两处「核验为实」均实证成立（见 §3.2）。
- C11 无报告、17 条待复核与 Lead 预批准口径一致。

## 四、第二轮：工程质量

### 4.1 globalSetup 实现（读源码 + 双分支定向复跑）

- `global-setup.ts`：spawnSync 显式 `encoding: 'utf-8'` ✓、注入 LANG/LC_ALL=en_US.UTF-8 ✓、
  `build.status !== 0` 抛错并附 stdout/stderr ✓、repoRoot 经 fileURLToPath 跨平台解析 ✓。
- 门控：`config.filteredProjects` + `/^(chromium|firefox|webkit)-/` 前缀判断正确。
  89a7eac 根因说明（Playwright 1.66 globalSetup 收到的 config.projects 恒全量）与
  门控缺陷证据日志 q01-a11y-gatebug.log（a11y 全量仍构建 13.9s）→ 修复后 q01-a11y.log
  跳过构建，链条完整。**本评审独立复跑双分支再次确认**（见 §七）。
- `playwright.config.ts` diff 仅将 re-export 改为 import+spread 以追加 globalSetup
  字段，无其他配置改动，属预批准例外的最小实现 ✓。
- `docs.spec.ts` beforeAll 重复 build 已删，仅起 preview 共享 globalSetup 产物 ✓；
  端口占用检查由「立即失败」改为 15s 宽限轮询后仍占用即失败——为相邻 spec 释放端口
  延迟的鲁棒性处理，保留失败语义，**非断言放宽**。
- `docs-sync.spec.ts` 复用同一 preview 模式（含 Windows taskkill /T 进程树清理），
  与 docs.spec 一致；共享 dist 路径正确（preview 直读 apps/docs 产物）。

### 4.2 集成场景质量（10 spec 逐个读源码）

全部为真实跨组件组合，断言真实行为，非组件级覆盖重复：

- button-group：Provider 尺寸继承 × 分组禁用传导（显式 disabled=false 覆盖）× 加载拦截。
  L36 `click({ force: true })` 是对 disabled 按钮验证「点击不入队」的必要手段
  （绕过 actionability 才能触达 disabled 元素），计数断言不放宽，非违规。
- form-input（4 条）：IME composition 事件级守卫（isComposing 期间 model/校验不动、
  compositionend 一次性提交）、校验触发/失败汇总/clearValidate、resetFields 快照、
  disabled 三控件传导。断言到 model 文本与错误文案级。
- overlay-form：Drawer 内 Form + 内层 Dialog 焦点圈定（Shift+Tab/Tab 逐控件断言）、
  ESC 顶层栈、滚动锁计数、z-index 递增、逐层焦点还原——组合链路组件级测试无法覆盖。
- dropdown-overlay：Dialog 内 Dropdown 外部点击只关菜单、ESC 顶层、command 广播。
- table-pagination：外部受控排序跨页语义（降序后第 1 页含全量最大记录 23）、
  row-key 跨页选择保留、sizes 重算切片页码保持。
- tabs-keyboard：跳过禁用、焦点进出面板、v-show 切换保留输入。
- message-lifecycle：Dialog 确认限时销毁（duration=600，3s 上限断言合理）、常驻跨
  Dialog 存活、closeAll、z-index 挂载序。
- theme-nested：嵌套 Provider 暗/亮子树、品牌色 CSS 实值断言、teleport 浮层主题继承、
  外层切换局部覆盖不变。
- docs-sync（2 条）：真实 playground（`__FIT_DEMO_BASE__`）props 调试传导按钮背景
  rgb 实值、重置回默认、真实源码/独立打开；分类隔离 + 站点暗色同步真实 iframe。
  20s/10s timeout 仅用于跨源 iframe 就绪等待，属新用例合理预算，非既有断言放宽。

### 4.3 禁放宽断言 / 禁批量更新快照核查

`git diff 8e66a7d..HEAD` 全文检索：无 `test.skip/test.fixme/retries` 改动；
无快照文件与 `toHaveScreenshot` 改动；既有断言零弱化（gallery.spec 仅新增断言）。
新增 timeout 共 5 处均在 docs-sync/message-lifecycle 新用例内且语义合理。
宿主修复 59c0cd8 实测仅 4 行（注释 + `.ig-msg { padding-top: 120px }`），纯布局避让，
未改任何断言/组件源码 ✓（报告表述文件有误，见 minor-2）。

### 4.4 O-1 立案与源码一致性

`form-item.vue` L96-113 实证：`validate(trigger)` 过滤后 `active` 为空时循环跳过、
L112 `internalMessage.value = ''` 无条件清空——change 触发的错误在 blur（无匹配
trigger 规则）时被清除，与 O-1 描述完全一致；form-input.spec 以 `nameInput.blur()`
规避取证的处理诚实（注释明示原因），立案交 Lead 不自修，符合权限边界。

## 五、耗时对比方法论复核

- 受控对比：同一 HEAD 仅切换 docs 构建策略、同机同 worktree 串行、两侧各 120 用例
  全绿无重试。日志实证：q01-docs-before.log 120 passed（10.3m，无 global-setup 行）；
  q01-docs-after.log 120 passed（6.6m，构建 11.7s 一次）。净节省 222s/-36% 算术成立。
- 全量口径：1.9h 明确标注与 D03 全量 e2e、Lead C11 静态链**并行高负载**，不与 4A
  基线直接同比；「优化前全量≈59.7m+外推」明确标注为**基线外推口径非本轮实测**。
  口径披露诚实，无夸大。

## 六、flaky 根因证据链复核

- **全量唯一 flaky（O-3）**：q01-e2e-full.log L954 首跑 `c03.spec.ts:11`
  firefox-tablet-768 墙钟 **45.5m**、L955 retry #1 6.1s；L1888「Test timeout of
  30000ms exceeded while running "beforeEach" hook」（page.goto('/')）、
  L1899「Tearing down "context" exceeded the test timeout」——30s 超时用例被拉长至
  45 分钟量级 + teardown 亦超时，符合 worker 进程饥饿特征而非页面行为慢；同 spec
  其余用例正常；定向单跑 q01-c03-flaky.log 8 passed（1.0m）无重试。**判决成立**：
  高负载环境项，非组件缺陷，立案 O-3 串行窗口建议合理。
  注：报告所述 error-context.md「页面快照为空」的产物已被后续运行覆盖，本评审无法
  独立复核该细节（minor-3），但日志证据链已足以支撑判决。
- **首轮集成 3 失败**：q01-integration-all.log L548「3 failed」，call log 实证
  `.fit-message-host` 子树「待办提醒」intercepts pointer events（三端 mobile-390），
  宿主布局根因成立；59c0cd8 修复后 q01-msg-fix.log 三端 3 passed（56.3s）无重试 ✓。
- **首轮集成 1 flaky（O-2）**：docs-sync webkit-mobile-390 preview 瞬时连接失败，
  报告 trace 网络层描述与「源码加载失败+重试」设计行为自洽，不放宽断言、立案交 Lead
  处理（apps/docs 超出允许路径），处置正确。

## 七、抽查复跑证据（本评审独立执行，定向、串行、沙箱外浏览器/沙箱内门禁）

端口 5338/5348 复跑前后均确认无 LISTENING 残留；同 worktree 串行执行。

| 项目                                           | 命令口径                                                                                                                                                                                                                                                                           | 结果                                                                                                  |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 集成抽 2 spec（chromium-desktop-1440）         | `FIT_TEST_PORT=5338 FIT_GALLERY_TEST_PORT=5348 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 ../../tests/e2e/integration/overlay-form.spec.ts ../../tests/e2e/integration/table-pagination.spec.ts` | **2 passed（49.1s）**；日志头「docs 构建完成，用时 28.1s」→ e2e 分支正确触发构建                      |
| a11y 门控子集                                  | 同 env，`--project=a11y-chromium ../../tests/accessibility/playground.spec.ts -g "light 主题无"`                                                                                                                                                                                   | **1 passed（16.9s）**；日志头「[global-setup] 未选中 e2e 项目，跳过 docs 构建」→ 门控修复独立验证成立 |
| lint / format:check / typecheck（沙箱内，v2/） | `pnpm lint && pnpm format:check && pnpm typecheck`                                                                                                                                                                                                                                 | oxlint 0 warnings 0 errors（542 files）；oxfmt 全部通过（676 files）；vue-tsc exit 0                  |
| 工作区                                         | `git status --porcelain`                                                                                                                                                                                                                                                           | 干净（复跑产物均被 gitignore）                                                                        |

开发自报日志抽查复核（磁盘消费，非重跑）：q01-e2e-full.log（1847 passed/1 flaky/1.9h、
构建 12.9s）、q01-c03-flaky.log（8 passed/1.0m）、q01-a11y.log（153 passed/2.1m+跳过行）、
q01-a11y-gatebug.log（153 passed/2.5m+构建 13.9s 缺陷证据）、q01-gate-a11y/e2e.log
（双分支）、q01-docs-before/after.log（120 passed，10.3m/6.6m）、q01-msg-fix.log
（3 passed/56.3s）、q01-integration-all.log（152 passed/3 failed/1 flaky/14.3m）、
q01-gates.log——**全部与报告数字一致**。

## 八、问题清单

### Major（0）

无。

### Minor（3，均为文档/证据留存瑕疵，不阻塞）

1. **矩阵/报告 e2e 行号漂移**：矩阵 §二.1#2、§二.2#12、§四 G-1 及报告 §二引用
   `gallery.spec.ts:L73`（icon currentColor 断言实际在 **L75-79**，L74 为注释）与
   `gallery.spec.ts:L83`「尺寸档位与分组继承」（该 test 实际在 **L90**，L83 是
   aria-label 断言）。语义映射正确，仅行号失准；建议勘误为 L75/L90。
2. **报告 §5.1 修复位置表述失准**：写作「`fixtures/integration/host.html` 的 .ig-msg
   场景加 padding-top」，实际 59c0cd8 改动文件为
   `fixtures/integration/scenes/message-lifecycle.vue`（host.html 零改动）。
   修复实质（仅布局避让）与判决不受影响。
3. **flaky error-context 产物未留存**：报告引用的
   `test-results/.../error-context.md`（空页面快照）已被后续运行覆盖，无法独立复核
   「快照为空」细节；日志证据链（45.5m/beforeEach goto 超时/teardown 超时/retry 6.1s/
   定向 8 passed）足以支撑判决。建议今后 flaky 判决的关键 test-results 产物随
   gate-logs 一并归档留存。

### 观察项（不计缺陷）

- global-setup.ts `spawnSync(..., { shell: true })` 触发 Node DEP0190 告警——沿袭
  docs.spec 既有模式（Windows pnpm 调用所需），非本次引入的新问题；如 Lead 后续统一
  改造 spawn 方式可一并处理。

## 九、判决

**ACCEPTED**。两轮评审通过：任务卡五项交付全部达成、矩阵审计无假等价/漏行/错映射、
globalSetup 门控修复经独立双分支复跑确认、无断言放宽/快照批量更新、flaky 判决证据链
成立、耗时口径诚实。3 个 minor 为文档勘误级，建议开发代理或 Lead 在合并前顺手修正
（不强制阻塞）。留待项（待 C11 17 条、O-1~O-3、G-2 披露）清单完整，可供 Lead/R01 消费。
