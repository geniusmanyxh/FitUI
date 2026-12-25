# A01 独立评审报告 — FitAiMarkdown / FitAiBubble

## 结论：**ACCEPTED**（major 0 / minor 3，minor 可合并后修）

- 评审对象：`fit2/a01-markdown`，`git diff 27e904e..030bf8a`（6 提交，38 文件，+2550/-4）
- 评审人：独立评审代理（非开发代理，未修改任何源码/测试/配置）
- 评审依据：任务卡 `docs/superpowers/tasks/A01.md`、计划第 8 章（L832-956）、
  ADR-001~006（核心 ADR-006 §2/§3/§4/§5）、AGENTS.md、开发自报 `A01-report.md`
- 评审日期：2026-12-25，worktree `H:\MyCodeSpace\FitUI\.worktrees\a01`

## 1. 独立复跑证据（真实执行，非转录开发日志）

环境：Git Bash，`LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8`，浏览器测试沙箱外执行、
显式 `FIT_TEST_PORT=5360 FIT_GALLERY_TEST_PORT=5370`、同 worktree 串行、
package 与 treeshake 未并行；visual 前经 wire.cjs 临时接线画廊，跑完
`git checkout -- v2/tests/fixtures/component-gallery/src/app.vue` 还原（trap 兜底）。
完整输出：`v2/gate-logs/lead-a01-rerun.log`（本地证据，不提交；18:28-18:55 实测）。

| 命令（v2/ 下）                                                                     | 结果                                                                                                        |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| pnpm lint                                                                          | ✅ 595 文件 0 warning / 0 error                                                                             |
| pnpm format:check                                                                  | ✅ 738 文件全部已格式化                                                                                     |
| pnpm typecheck（vue-tsc）                                                          | ✅ 0 错                                                                                                     |
| pnpm test:unit                                                                     | ✅ 62 文件 / **908/908**（ai：markdown 30 + bubble 10）                                                     |
| pnpm build:ai ×2                                                                   | ✅ 幂等，两次后 tracked 零 diff                                                                             |
| pnpm test:package                                                                  | ✅ **48/48**                                                                                                |
| pnpm test:treeshake                                                                | ✅ **8/8**（与 package 串行）                                                                               |
| playwright --project=chromium-\* --project=firefox-\* --project=webkit-\* a01.spec | ✅ **108/108**（12 项目全矩阵，超出「至少 2 项目」抽检要求，含 chromium-desktop-1440 与 webkit-mobile-390） |
| playwright --project=a11y-chromium a01.spec                                        | ✅ **14/14**（5 示例×明暗 + 动态交互态 2 + 画廊明暗 2，axe 零 serious/critical）                            |
| playwright --project=visual-chromium a01.spec                                      | ✅ **2/2**（明暗基准 threshold:0 零漂移；未使用 --update-snapshots）                                        |

覆盖率未独立重跑（任务允许可选）：采信开发日志 `v2/gate-logs/a01-coverage.log`
（全局 92.92% stmts / 85.39% branches / 96.59% funcs / 93.28% lines，达 90/85/90/90 阈值）。
复跑结束后 `git status`：tracked 干净，仅 a01 原有 4 个未跟踪 .sha 证据文件，接线已还原。

## 2. 第一轮：需求符合性（逐条对照任务卡 + 计划第 8 章）

| 验收项                                                                           | 结论           | 证据（文件:行号）                                                                                                                                                                    |
| -------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Markdown 解析契约：html:false 转义、linkify 关闭                                 | ✅             | parse.ts:64；markdown.test.ts:78-90（script/img onerror 转义）；e2e a01.spec.ts:21-38                                                                                                |
| 链接协议白名单 http/https/mailto/tel，其余中和为纯文本                           | ✅             | parse.ts:34-53（validateLink 挂载 parse.ts:65）；控制字符剔除防 `java\tscript:` 绕过 parse.ts:39-46；parse.test.ts:12-36、markdown.test.ts:65-76                                     |
| 外链 rel="noopener noreferrer"，http/https 加 target=\_blank                     | ✅             | parse.ts:71-77；markdown.test.ts:47-63；e2e:15-18（另见 minor-3）                                                                                                                    |
| 图片仅 http/https/相对地址，data: 等降级 alt 纯文本                              | ✅             | parse.ts:56-60、79-85；markdown.test.ts:92-105、parse.test.ts:94-107                                                                                                                 |
| shiki dynamic import 按需异步；无代码块不加载；加载前等宽纯文本降级              | ✅             | markdown.vue:53（唯一 import('shiki')，parse.ts 不静态引运行时）；e2e:56-75 网络断言（无代码块页 shiki 请求=0，有代码块>0）；降级 markdown.test.ts:107-119                           |
| 卸载后不 setState 泄漏；竞态保护                                                 | ✅             | markdown.vue:21-26（onScopeDispose+seq）、55/71 双守卫、74 catch 兜底；markdown.test.ts:203-229；shiki-fallback.test.ts 两条防御路径                                                 |
| 流式增量：既有块 DOM 保留                                                        | ✅             | parse.ts:88-116 顶层分块；markdown.vue:90 keyed v-for；单测 markdown.test.ts:191-201 节点同一性断言；e2e:77-93 DOM 标记验证（另见 minor-1）                                          |
| Bubble：message 受控、role 方位（user 右/assistant 左/system 居中）              | ✅             | bubble.vue:29、bubble/style/index.css:14-23（system 无头像）；bubble.test.ts:17-28；e2e:95-120                                                                                       |
| status 呈现：pending 占位/streaming 光标/error/cancelled 语义色/completed 无提示 | ✅             | bubble.vue:16-25、46-61；css:95-159；bubble.test.ts:73-117；e2e:122-143 三结局切换                                                                                                   |
| 头像/名称/内容插槽，默认内容经 FitAiMarkdown                                     | ✅             | bubble.vue:31-51（default 作用域携带 message）；bubble.test.ts:30-71；e2e:145-156                                                                                                    |
| live region 播报                                                                 | ✅（有改进点） | bubble.vue:54-61 role="status"；a11y 14/14；见 minor-2                                                                                                                               |
| 共享数据模型经 ../types 消费（计划 8.2 / ADR-006 §2）                            | ✅             | bubble/types.ts:1、bubble.vue:4；ai/src/types.ts 零触碰                                                                                                                              |
| 明暗主题                                                                         | ✅             | 两套 style/index.css 全部语义变量随 data-fit-theme；e2e:158-184 计算样式断言；a11y/visual 明暗双跑                                                                                   |
| 键盘与无障碍                                                                     | ✅             | pre tabindex=0 + aria-label（markdown.vue:94-96，横向溢出键盘滚动）；链接/pre focus-visible（markdown css:78-81、105-108）；头像 role=img+aria-label；axe 零严重违规                 |
| 生命周期清理                                                                     | ✅             | 组件本体无计时器/监听器；异步 seq+disposed 守卫；示例 timer 均 onScopeDispose 清理（markdown/examples/streaming.vue:19、bubble/examples/streaming.vue:24）                           |
| CSS 仅引用 tokens、禁硬编码颜色                                                  | ✅             | 两套组件 css 颜色/间距/圆角/字体全走 --fit- 变量，零硬编码色值；高亮 10 语义类复用 C11 映射                                                                                          |
| 示例 ≥2/组件、vapor、内联自包含模拟                                              | ✅             | markdown 4 个 + bubble 3 个，全部 `<script setup lang="ts" vapor>`，流式示例内联 timer，无 playground 内部 import                                                                    |
| meta/文档/画廊/浏览器验收/生成器产物                                             | ✅             | meta category=data、docs ai/<dir>（ADR-006 §5）；文档含「无」API 标注与 Vapor/受控流式说明；画廊 a01.vue 静态摆拍；build:ai 幂等、package/treeshake 全绿、ui 产物零变化（.sha 证据） |

计划 8.4 中「滚动跟随 / Enter 发送 / 输入法组合」属 BubbleList/Sender（A02/A03）契约，
不在本卡范围，未据此扣分。

## 3. 第二轮：工程质量

- **Vapor 合规**：全部新增 .vue 经 `grep -L 'script setup lang="ts" vapor'` 核查零缺失；
  源码 grep 无 getCurrentInstance / instance.proxy / $el / h() / VNode / slots.default() /
  globalProperties / vaporInteropPlugin / Options API（仅 meta/full.ts 的合法对象导出）。
- **defineModel 陷阱 1**：两组件均纯受控 props（content / message），无 defineModel、
  无 emits、无 defineExpose，陷阱不适用；受控更新有单测覆盖（bubble.test.ts:119-130）。
- **计时器/监听器/异步清理**：组件无计时器；shiki 异步链 seq+disposed 双守卫、catch 兜底、
  缓存按当前块剪枝（markdown.vue:44-51）防流式中间态膨胀；示例 timer 全部清理。
- **TS strict**：typecheck 零错；索引访问显式收敛（parse.ts:94/104 as Token 等），
  无 any/@ts-ignore；公开 API 中文 JSDoc（types.ts、index.ts、parse.ts 导出函数均有）。
- **测试质量**：单测 40 例断言真实（DOM 节点同一性、网络请求计数、token 语义类、
  竞态终值、卸载泄漏）；e2e/a11y/visual 断言具体且可失败；grep 无 .skip/.only/xit；
  无降阈值/ignore 注释；visual threshold:0 且仅自建 a01-{light,dark}.png 基准。
- **越界核查**：diff 38 文件逐一比对任务卡 allowed_paths，全部命中
  （markdown/、bubble/、生成器再生成的 index/full/style.ts+generated/、
  package.json 仅 exports 管线产物且 sideEffects 既有 glob 已覆盖新组件、
  画廊 a01.vue、e2e/a11y/visual 仅 a01 spec 与自己的基准、docs ai/{markdown,bubble}.md、
  A01-report.md）。**冻结文件零触碰**：
  `git diff --name-only 27e904e..030bf8a -- v2/pnpm-lock.yaml v2/pnpm-workspace.yaml v2/package.json v2/playwright.config.ts v2/internal v2/packages/ui v2/tests/fixtures/component-gallery/src/app.vue v2/packages/ai/src/types.ts` 输出 0 行。

## 4. 问题清单

### Major（阻断合并）：无

### Minor（可合并后修）

1. **流式块 keyed v-for 使用索引 key，DOM 保留承诺仅对「追加式」流式成立**
   - 证据：`v2/packages/ai/src/markdown/markdown.vue:90`（`:key="index"`）。
     追加场景既有块索引不变、DOM 保留（e2e 已验证）；但若内容在列表中部插入/删除块
     （如流式中途修订前文），索引复用会让后续块 DOM 身份错位（内容仍正确更新，
     但块内用户选区/焦点等瞬态会丢失）。
   - 建议：key 改为「块类型+稳定序号+内容哈希」或增量 diff 分配稳定 id；属流式块级
     模型的已知边界延伸，与偏差 6 同族，可留给 A03/Q02 一并处理。
   - 复现：`pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 a01.spec`（现有用例通过；中部插入场景无覆盖）。
2. **role="status" live region 条件渲染，播报可靠性依赖读屏器实现**
   - 证据：`v2/packages/ai/src/bubble/bubble.vue:54-61`（`v-if="statusText"`）。
     live region 连同内容一次性插入 DOM，部分读屏器对「新插入的 live region 自带文本」
     不保证播报；最佳实践是常驻空 region 仅变更文本。axe 静态检查无法覆盖此动态播报语义
     （a11y 14/14 通过不构成反证）。
   - 建议：改为常驻 `role="status"` 容器 + 文本插值（completed 时清空），样式按空态收起。
   - 复现：`pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium a01.spec`（通过；播报时序需读屏器人工验证）。
3. **target=\_blank 判定未复用协议归一化，与 isSafeLink 口径不一致**
   - 证据：`v2/packages/ai/src/markdown/parse.ts:74`
     （`SAFE_IMAGE_PROTOCOL.test(String(token.attrGet('href') ?? ''))` 用原始 href，
     未经 parse.ts:39-46 stripControlChars）。含前导空格的 ` https://x` 会通过
     validateLink 放行渲染为链接，但不加 target=\_blank，行为不一致。无安全影响
     （rel 恒加、协议白名单已在解析期把关），纯一致性瑕疵。
   - 建议：判定前同样过 stripControlChars；顺手可将该正则改名（SAFE_IMAGE_PROTOCOL
     复用于链接语义易误读）。
   - 复现：`pnpm vitest run packages/ai/src/markdown`（现有 30 例通过；该口径差异无专例）。

## 5. 开发报告披露偏差逐条定性（A01-report.md §5）

| #   | 偏差                                                     | 定性   | 理由                                                                                                                           |
| --- | -------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| 1   | 画廊相对路径引 ai 源码入口                               | 可接受 | 依赖冻结下 C01 先例一致；a01.vue:5-7 注释明示；Lead 接线后可换正式依赖                                                         |
| 2   | shiki codeToTokensBase+includeExplanation scope 前缀映射 | 可接受 | 满足「配色走语义 tokens 明暗自适应」硬约束；parse.test.ts:126-153 全语义类覆盖；keyword.operator 归 keyword 与计划前缀规则一致 |
| 3   | 内置 ~35 语言白名单 + bundledLanguages 兜底              | 可接受 | bundledLanguages 无法离线静态查询的务实解；两条路径均有测试（shiki-fallback.test.ts:13-25、markdown.test.ts:180-189）          |
| 4   | 图片白名单较链接更严（拒 data:，mailto/tel 降级）        | 可接受 | 符合任务卡「图片仅 http/https/相对地址」；测试覆盖                                                                             |
| 5   | 无协议相对地址/锚点放行                                  | 可接受 | 「协议白名单」的合理解释，AI 文档内链常见；带协议非白名单一律中和有测试                                                        |
| 6   | 嵌套容器内 fence 不高亮                                  | 可接受 | 流式块级增量模型自然边界；文档未承诺嵌套高亮；parse.test.ts:80-84 显式固化该行为；建议随 A03/Q02 评估（关联 minor-1）          |
| 7   | jsdom Blob.stream 桥接仅在单测文件                       | 可接受 | markdown.test.ts:7-16，目标浏览器原生支持，组件与产物零改动；属环境补齐非放水                                                  |
| 8   | 覆盖率首轮 branches 84.52% → 85.39%                      | 可接受 | 修复手段为删死防御分支+新增 19 例真实断言，未降阈值/未改公共配置/未加 ignore；visual 复跑零漂移证明重构无渲染回归              |
| 9   | app.vue 临时接线已还原                                   | 可接受 | 本次复跑同样临时接线并还原；git status 实测 tracked 干净，提交链无 app.vue                                                     |
| 10  | markdown 第 4 个示例 security                            | 可接受 | 任务卡要求 ≥2，超额交付且为 e2e 安全断言提供独立演示页，meta/文档同步登记                                                      |

## 6. 冻结文件 / 越界核查结论

- 冻结清单（pnpm-lock.yaml / pnpm-workspace.yaml / v2/package.json / playwright.config.ts /
  internal/** / packages/ui/** / 画廊 app.vue / ai/src/types.ts）：**零触碰**（第 3 节命令输出 0 行）。
- diff 文件全部位于任务卡 allowed_paths；package.json 变更仅 build:ai 管线 exports 产物；
  生成文件均带「禁止手改」头且 build:ai ×2 幂等零 diff，证明经生成器产出。
- 评审过程未修改任何源码/测试/配置；唯一写入为本报告。

## 7. 评审提交

- 本报告：`docs/superpowers/reports/A01-review.md`（UTF-8，oxfmt 格式化后 format:check 通过）
- 提交：`docs(reports): A01 独立评审报告（结论与问题分级）`（仅暂存本文件）
