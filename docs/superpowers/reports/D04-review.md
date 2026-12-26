# D04 独立评审报告 — AI 文档区 / 搜索互斥 / 聊天示例框架 / ai-mock

- 评审对象：分支 `fit2/d04-docs-ai`，`git diff 27e904e..75f00f5`（worktree `.worktrees/d04`）
- 评审代理：全新独立评审（非开发代理，零源码改动，仅提交本报告）
- 依据：任务卡 `docs/superpowers/tasks/D04.md`、AGENTS.md、ADR-001~006（重点 ADR-006 §4/§5、
  ADR-003 §7）、计划 8.4 / 9.2 / 9.3、开发自报 `D04-report.md`
- 可信基线：`v2/gate-logs/lead-d04-rerun.log`（Lead 复跑：lint/format/typecheck 0 错、
  unit 59 文件全过、build:ai 幂等×2 零 diff、package 48/48、treeshake 8/8、
  docs 全量回归 216/216、tracked 干净）

## 判决

**ACCEPTED**。0 major / 1 minor（可合并后修）。两个专项均定性为可接受（见第四节）。
评审代理独立复跑全部通过（见第六节），冻结文件零触碰，除证据日志归档（专项 a，判可接受）外
零越界。

## 一、第一轮：需求符合性（逐条对照任务卡）

| #   | 交付项                  | 结论 | 证据                                                                                                                                                                                                                                                                                                                                               |
| --- | ----------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | ai/index.md 完善        | PASS | `v2/apps/docs/ai/index.md:5-35` 消费生成 `docs-nav.json` 动态渲染分类与 `:href` 链接，空 nav 时占位文案（L35）；L37-48 首版规划表用纯文本路径防死链；L50-126「聊天示例框架」章节含 ADR-006 §4 冻结范式可复制 Vapor SFC（timer 逐段增量 / AbortController 停止取消 / try-catch 错误 / 状态流转 / onUnmounted 清理），明示组件受控、业务负责模型请求 |
| 2   | ai/installation.md 完善 | PASS | 独立安装（L3-5）、Vapor vite 插件按需（L18-35，正确规避 unplugin 陷阱 ADR-001 §8）、VDOM Resolver（L37-49）、子路径（L51-58）、全量入口（L60-70）、主题与 FitConfigProvider 跨包用法（L72-102，props theme/size/locale 与 `packages/ui/src/config-provider/types.ts:6-12` 一致）、隔离说明（L12-16）；命令块可复制                                 |
| 3   | AI 搜索限定（对接 D03） | PASS | 零配置改动成立：双侧 filter 由 D01 落地于 `apps/docs/.vitepress/config.ts:159-169`（自包含函数、pathname 前缀双侧过滤），本 diff 未触碰该文件；D04 按任务卡「验证补缺」分支补互斥 e2e，分工在报告 §三 写明                                                                                                                                         |
| 4   | ai-mock.ts              | PASS | `v2/apps/playground/src/ai-mock.ts`：纯 TS、无 vue、无网络（全文零 import）；`createMockStream({chunks,interval,signal,failAt,error})` async generator，取消干净结束、错误注入保留已产出段；单测 8 例覆盖完整产出/中途取消/预先取消/错误路径（fake timers）；未进任何组件示例源码（grep 全仓仅单测引用）                                           |
| 5   | e2e d04.spec.ts         | PASS | 4 用例：总览/安装可达（nav 数据驱动）、搜索双侧互斥、分类隔离回归、安装页代码块复制（chromium 读真实剪贴板，firefox/webkit 注入 writeText 记录桩实证文本）；命中 12 项目（Lead 基线 48/48 + 本评审 2 项目抽检 8/8）；`playwright.config.ts` 零改动                                                                                                 |
| 6   | 报告                    | PASS | `D04-report.md` 含隔离证据（§五）、单测红绿（§四）、两轮自检（§七）、偏差披露（§八：零配置改动 / 空 nav 断言 / 5358 端口 / 覆盖率口径 / A 系列遗留）                                                                                                                                                                                               |

验收标签：documentation ✓（两页完善 + docs:build 死链零容忍通过）、browser-verified ✓
（真实浏览器复跑见第六节）、unit-tests ✓（8/8 复跑）。

### A01/A02 占位断言逻辑专项核验（读 spec 逻辑，未手写重复清单）

`v2/tests/e2e/docs/d04.spec.ts:19-22` 直接读生成产物
`packages/ai/src/generated/docs-nav.json`（当前 categories 五类全空，实测确认）：

- **空 nav（现状）**：`aiEntries=[]` → L123 `expectedPages` 为空集；L119-121 从
  `.VPDoc a[href^="/ai/"]` 中剔除 installation 链接后 `linkedPages` 亦为空集，
  L124 集合相等成立；L125-126 追加断言占位文案「AI 组件文档建设中」。逻辑正确。
- **合并后自动升级**：nav 填充后 index.md 动态渲染 `/${item.docs}` 链接（docs 字段格式
  `ai/<dir>`，与 ui 侧生成产物 `components/<dir>` 同构，实测核对）；L124 升级为
  「链接集合与 nav 完全一致」，L129-133 逐页 `page.request.get` 断言可达且含组件名。
  无 `.html` 后缀的可达性已由现有用例实证（`page.goto('/ai/installation')` 在
  preview 下通过，L136-138）；L120 的 `.html`/hash 归一化兼容两种 href 形态。
  **无需改 spec 即自动升级，逻辑成立。**
- 搜索互斥双向闭环：基础区先证 `FitButton` 有结果（词元存在于索引，L144-152），
  AI 区断言无结果（L169-170）；「单独」基础区无结果（L154-155）+ AI 区「安装」
  结果全 `/ai/`（L160-167）；与 d03.spec 既有 AI 侧「单独」断言互补，无重复清单。

## 二、第二轮：工程质量

| 检查项           | 结论 | 证据                                                                                                                                                                                                                                                 |
| ---------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ai-mock 确定性   | PASS | 固定 chunks + fake timers 精确推进（49/1ms、79/1ms 边界断言），无随机/网络/时钟依赖；abort 优先于 failAt 有专项用例                                                                                                                                  |
| ai-mock 清理     | PASS | `ai-mock.ts:19-32` delay 双路径清理：abort 路径 clearTimeout + `{once:true}` 自动移除监听；超时路径显式 removeEventListener；8 用例均断言 `vi.getTimerCount()===0`                                                                                   |
| ai-mock 类型安全 | PASS | strict 下零 any / 零 @ts-ignore；`AsyncGenerator<string,void,void>` 显式标注；readonly chunks；Lead typecheck 0 错佐证                                                                                                                               |
| TDD 红绿真实性   | PASS | `gate-logs/d04-unit-red.log`：`Failed to resolve import "../../../apps/playground/src/ai-mock"`（行为缺失失败，16:52:05）；`d04-unit-green.log`：8 passed（16:52:42）。红因真实、绿数一致；实现与测试同提交（a70da2a），红证据以归档日志为准，可接受 |
| docs vue3.5 边界 | PASS | docs 改动仅两个 .md；index.md `<script setup>` 无 vapor 标记（VitePress vue3.5 运行时正确用法）；vapor SFC 仅存在于围栏代码块（教学文本，不执行）；零新增依赖（无任何 package.json 改动）；ai-mock 零 vue import                                     |
| Vapor 禁令       | PASS | 新增运行时代码（ai-mock/spec/单测）无 Options API / getCurrentInstance / h() / VNode 等禁令项；示例代码块为 `<script setup lang="ts" vapor>`                                                                                                         |
| 断言纪律         | PASS | 无 test.skip / 无断言放宽 / 无 --update-snapshots；clipboard 桩为跨浏览器实证手段而非绕过（chromium 走真实剪贴板）                                                                                                                                   |
| 提交规范         | PASS | 4 提交均 Conventional Commits + 中文（feat(playground)/docs(docs)/test(docs)/docs(superpowers)），scope 小写                                                                                                                                         |

### 越界与冻结核查

`git diff --name-only 27e904e..75f00f5` 全集 17 文件：任务卡 allowed_paths 内 6 文件
（两 .md、ai-mock.ts、单测、d04.spec、D04-report.md）+ `v2/gate-logs/d04-*.log` 11 文件
（专项 a）。冻结清单正则核查（pnpm-lock.yaml / pnpm-workspace.yaml / v2/package.json /
playwright.config.ts / v2/internal/** / packages/ui/** / packages/ai/src/** /
component-gallery/src/app.vue）**零命中**。`.vitepress/` 零改动（与「零配置改动」自报一致）。

## 三、问题清单

### major（阻断合并）

无。

### minor（可合并后修）

1. **聊天示例的模拟流 delay 未示范计时器清理，与 ai-mock 的清理标准不一致**
   - 证据：`v2/apps/docs/ai/index.md:80`
     `await new Promise((resolve) => setTimeout(resolve, 80))` —— abort 后挂起的
     setTimeout 不被 clearTimeout，仍会触发一次（≤80ms 延迟后生成器才检查
     `signal.aborted` 返回）；停止响应有最长一个 interval 的滞后，且与 AGENTS §3
     「所有计时器必须有清理机制」的字面要求存在张力。对照
     `v2/apps/playground/src/ai-mock.ts:19-32` 已实现的可中断 + 双路径清理 delay。
   - 影响评估：文档教学代码、非运行组件；onUnmounted abort（L117）保证卸载后不再
     写入消息内容，残留一次性计时器无泄漏实害，故不阻断。但该示例是 ADR-006 §4
     冻结范式的「可复制样板」，会被 A 系列示例照抄，宜示范最佳实践。
   - 建议：示例 delay 改为 abort 可中断模式（addEventListener('abort', ...) +
     clearTimeout，与 ai-mock.ts 同款），或至少加注释说明挂起计时器的边界。
   - 复现命令（静态审查）：`sed -n '77,84p' v2/apps/docs/ai/index.md`

### 观察项（不计缺陷）

- gate-logs 归档与 AGENTS §7 字面冲突的制度化建议见专项 a；建议 Lead 在 AGENTS §7
  或任务卡模板中明确「证据日志归档例外」的目录/命名/体量边界，消除逐任务解释成本。
- d04.spec `spawn(..., { shell: true })` 触发 Node DEP0190 告警，沿袭 docs.spec /
  global-setup 既有模式（Q01 评审已记观察项），非本次引入。

## 四、两个专项定性

### a) `git add -f` 提交 11 个 v2/gate-logs/*.log —— **可接受（证据归档）**

- 事实：根 `.gitignore:3` 规则 `*.log`；`git ls-files v2/gate-logs/` 显示 base 已
  tracked D03 的 5 个日志（d03-e2e.log 等，入库提交 f0201ce），D04 沿用先例新增
  11 个 d04-*.log（提交 75f00f5，与报告同 commit、报告 §十一逐一索引）。
- 先例链：D03-review minor-2 明确批评「30s 钩子超时直接日志未入库」并**要求保留
  原始失败日志**，f0201ce 据此补档且 D03 终判 ACCEPTED；Q01-review 观察项亦建议
  「关键 test-results 产物随 gate-logs 一并归档留存」（Q01-review.md:210-214），
  Q01-evidence/ 摘录归档被接受。评审实践已将「证据归档」与 §7 禁止的
  「产物/缓存/调试日志」区分对待。
- 内容核验：11 个日志均为命名规范的门禁/红绿/e2e 结果证据（非调试散log），体量
  合计约 40KB，报告逐条引用；红绿日志经去 ANSI 核读，数字与自报一致
  （red：import 解析失败 1 failed；green：8 passed；e2e 4/48/216 passed）。
- 结论：判**可接受**，不列违规。gate-logs 不在任务卡 allowed_paths 的字面缺口
  由先例覆盖；建议 Lead 制度化（见观察项），后续任务无需再逐案裁量。

### b) ai-mock.ts 位于共享 playground 应用 —— **在界内且不影响既有行为**

- allowed_paths 明确列出 `v2/apps/playground/src/ai-mock.ts` ✓。
- 隔离性：全新独立文件，全仓 grep `ai-mock` 仅两处引用——单测 import 与 index.md
  说明文字；playground 既有源码（main/router/协议）零 import、零改动（diff 中
  playground 仅此一文件）。
- 行为验证：本评审真实浏览器复跑 playground `smoke.spec + protocol.spec`
  chromium-desktop-1440 **11/11 passed（49.0s，exit 0）**，挂载/索引/协议校验/
  错误态全部不受影响。

## 五、开发自报偏差披露核验

报告 §八 5 项偏差全部属实：零配置改动（config.ts 不在 diff）、空 nav 数据驱动断言
（spec 逻辑核验见第一节）、5358 端口硬编码有注释（d04.spec.ts:10-14）、覆盖率口径
（vitest include 不含 playground，属既有公共配置，非本次改动）、A 系列遗留依赖
（示例组件 API 标注「以各组件页为准」，停止按钮用原生 button 不臆造 API）。
无未披露偏差。

## 六、评审代理独立复跑（真实执行，非转录日志）

环境：Git Bash / Windows，cwd `v2/`，`LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8`，
浏览器命令沙箱外执行；运行前 `netstat -ano | grep LISTENING` 确认
5362/5372/5358 空闲；同 worktree 串行；未使用 --update-snapshots。

| #   | 命令（cwd v2/，浏览器命令前缀 `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts`，env `FIT_TEST_PORT=5362 FIT_GALLERY_TEST_PORT=5372`） | 结果                       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| 1   | `pnpm vitest run tests/unit/ai-mock`                                                                                                                                                | exit 0，**8/8 passed**     |
| 2   | `--project=chromium-desktop-1440 --project=firefox-tablet-768 d04.spec`                                                                                                             | exit 0，**8/8**（58.4s）   |
| 3   | `--project=chromium-desktop-1440 docs.spec d03.spec`                                                                                                                                | exit 0，**14/14**（1.6m）  |
| 4   | `--project=chromium-desktop-1440 smoke.spec protocol.spec`                                                                                                                          | exit 0，**11/11**（49.0s） |

复跑后 netstat 复核 5362/5372/5358 零残留监听。归档日志数字交叉核验：
d04-e2e-chromium.log 4 passed / d04-e2e-all.log 48 passed / d04-e2e-noenv.log
4 passed / d04-e2e-regression.log 216 passed（15.9m），与自报一致；Lead 基线
（lead-d04-rerun.log）与上述抽检无矛盾。

## 七、结论

**ACCEPTED**：任务卡六项交付全部达成且经真实浏览器与单测复跑证实；A01/A02 合并后
断言自动升级逻辑成立；冻结文件零触碰；两专项均判可接受。1 条 minor（示例 delay
计时器清理示范）可合并后随 A 系列示例落地时一并修复，不阻断集成。
