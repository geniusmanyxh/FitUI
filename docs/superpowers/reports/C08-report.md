# C08 交付报告 — 反馈组件（FitAlert / FitMessage / FitNotification）

## 任务信息

| 项目     | 值                                                                    |
| -------- | --------------------------------------------------------------------- |
| 任务卡   | `docs/superpowers/tasks/C08.md`                                       |
| 分支     | `fit2/c08-feedback`（worktree `.worktrees/c08`）                      |
| 基线     | `09cfc86`                                                             |
| 迁移基线 | `docs/superpowers/specs/migration-inventory.md` L40-42（5+8+6=19 条） |
| 契约     | ADR-005 第 3 节（消息/通知系统冻结契约）、ADR-004§6（图标）           |
| 状态     | **READY_FOR_REVIEW**                                                  |

## 完成内容

1. **FitAlert**（静态提示）：四语义类型（error→danger）、title/description、closable 自隐藏 + close 事件、showIcon 状态图标、`icon` 属性收 `FitIconData` 对象（旧字符串图标名移除）、icon/title/default 三插槽。
2. **FitMessage 系统**（ADR-005§3）：模块级 `reactive` 纯数据队列 `message/queue.ts`（入队/合并/关闭幂等/onClose 恰好一次）+ `useMessage()`（message/success/warning/info/danger/closeAll，字符串简写归一化）+ 显式 `FitMessageHost`（Teleport body 顶部居中、`teleportProps` 主题继承、`nextZIndex()` 统一 z-index、计时器归宿主 watch deep+sync 管理、grouping 合并重启计时器、`onScopeDispose` 全量清理）。
3. **FitNotification 系统**（同构）：+title/position 四象限独立堆叠（底部 column-reverse）/onClick（关闭按钮 `.stop` 互斥）；四角容器恒渲染 `aria-live="polite"`（persistent live region）；默认 4500ms、showClose 默认 true；grouping 键 type+content+title+position。
4. **样式**：`.fit-` BEM + `--_fit-<comp>-` 内部变量，颜色全走语义 tokens；计数徽标状态色底 + elevated 前景（明暗对比均 ≥5:1）；入场动画尊重 `prefers-reduced-motion`；关闭按钮沿 tag/alert 先例（14px、hover 16%、focus-visible 环）。
5. **示例**：alert basic/custom；message basic/options（常驻/grouping/短驻/句柄/closeAll）；notification basic/position（onClick 计数/四象限）。均自包 `FitConfigProvider` 且宿主显式置于 Provider 子树内。
6. **画廊分片** `sections/c08.vue`：Alert 矩阵（10 条）+ Message 静态 12 条 + Notification 静态 8 条；`app.vue` 临时接线自检后已 `git checkout` 还原（未提交）。
7. **浏览器验收**：e2e/a11y/visual 三类 c08 规格 + 明暗视觉基准 PNG。
8. **文档**：alert/message/notification 三页（安装导入/DemoFrame/DemoPanel/Props/Events/Slots/Exposes/CSS Variables/无障碍/Vapor 说明/源码链接；message/notification 显著标注宿主显式挂载必读 + 破坏性变更表）。
9. **生成器再生成**：19 组件入口（+3），package.json dev/publishConfig 导出同步（仅新增三组件子路径）。

## 修改范围

新增 44 文件 / 修改 7 文件（均在 allowed_paths 内；生成文件仅经生成器/构建管线产出）：

- `v2/packages/ui/src/alert/`（9）：alert.vue、types.ts、icons.ts、index.ts、component.meta.ts、style/index.css、examples/{basic,custom}.vue、**tests**/alert.test.ts
- `v2/packages/ui/src/message/`（13）：message.vue、message-host.vue、queue.ts、use-message.ts、types.ts、icons.ts、index.ts、component.meta.ts、style/index.css、examples/{basic,options}.vue、**tests**/{message,queue}.test.ts
- `v2/packages/ui/src/notification/`（13）：同构 + use-notification.ts、notification{,-host}.vue、examples/{basic,position}.vue
- `v2/tests/e2e/components/c08.spec.ts`、`v2/tests/accessibility/components/c08.spec.ts`、`v2/tests/visual/components/c08.spec.ts`
- `v2/tests/fixtures/component-gallery/src/sections/c08.vue`
- `v2/tests/visual/__snapshots__/visual-chromium/c08-{light,dark}.png`
- `v2/apps/docs/components/{alert,message,notification}.md`
- 修改（生成器/构建同步）：`v2/packages/ui/package.json`、`src/index.ts`、`src/full.ts`、`src/style.ts`、`src/generated/{manifest.json,whitelist.ts,docs-nav.json}`

未改任何公共配置/锁文件/他人文件；`app.vue` 临时接线已还原。

## 迁移对照表（旧 19 条用例 → 新行为测试）

### FAlert（5 条，`packages/fit-ui/src/FAlert/__tests__/alert.test.ts`）

| #   | 旧用例                                               | 新测试（alert.test.ts）                                  | 结果 |
| --- | ---------------------------------------------------- | -------------------------------------------------------- | ---- |
| 1   | should render correctly                              | 迁移①：title + 默认插槽 + closable 渲染，root role=alert | 通过 |
| 2   | should render with different types                   | 迁移②：四类型修饰类（error→danger）                      | 通过 |
| 3   | should emit close event when close button is clicked | 迁移③：点击关闭发出 close 并自隐藏                       | 通过 |
| 4   | should not show close button when closable is false  | 迁移④：默认无关闭按钮                                    | 通过 |
| 5   | should render without title                          | 迁移⑤：无 title 不渲染标题区                             | 通过 |

### FMessage（8 条，`packages/fit-ui/src/FMessage/__tests__/message.test.ts`）

| #   | 旧用例                                        | 新测试                                                                                      | 结果               |
| --- | --------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------ |
| 1   | mount with default message                    | message.test 迁移①（content/role=alert）+ queue.test 入队默认值（default→info）             | 通过               |
| 2   | renders different message types               | message.test 迁移②：四类型修饰类（default→info、warn→warning、error→danger）                | 通过               |
| 3   | shows close button when showClose is true     | message.test 迁移③④：showClose 控制关闭按钮                                                 | 通过               |
| 4   | emits close event when close button clicked   | message.test 迁移③④（close emit）+ host「点击关闭按钮：移除队列项并触发 onClose」           | 通过               |
| 5   | auto closes after duration                    | host 迁移⑤：duration=1000 到时自动关闭（fake timers）                                       | 通过               |
| 6   | does not auto close when duration is 'notime' | host 迁移⑥替代：duration=0 不自动关闭且默认 showClose + queue.test duration0 默认 showClose | 通过               |
| 7   | applies custom zIndex                         | host 迁移⑦替代：Teleport body + nextZIndex 分配（≥2001）；旧自定义 zIndex 移除              | 通过（破坏性替代） |
| 8   | renders with slot content                     | message.test 迁移⑧：默认插槽覆盖 content 文本                                               | 通过               |

### FNotification（6 条，`packages/fit-ui/src/FNotification/__tests__/notification.test.ts`）

| #   | 旧用例             | 新测试                                                           | 结果 |
| --- | ------------------ | ---------------------------------------------------------------- | ---- |
| 1   | mount with default | notification.test 迁移①③（title+content）+ queue.test 入队默认值 | 通过 |
| 2   | type variants      | notification.test 迁移②：类型修饰类（error→danger）              | 通过 |
| 3   | title and message  | notification.test 迁移①③：title + content（旧 message 字段更名） | 通过 |
| 4   | position variants  | host 迁移④替代：position 落入对应象限，四象限独立堆叠            | 通过 |
| 5   | show close button  | notification.test 迁移⑤：showClose 默认 true；false 不渲染       | 通过 |
| 6   | close event        | notification.test 迁移⑥：点击关闭按钮发出 close                  | 通过 |

队列纯单测（不挂组件）另覆盖：入队默认值/字符串简写、grouping 合并键与计数、句柄幂等、closeMessage(id) 未知 id 无副作用、closeAll 逐条 onClose、id 单调递增（message 9 条 + notification 7 条）。

## 破坏性变更清单（ADR-005§3 七行 + 附加）

| #   | 旧版行为 / API                                  | 2.0 替代                                                                              |
| --- | ----------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1   | `createApp` 隐式建应用动态挂载                  | 显式挂载 `FitMessageHost` / `FitNotificationHost`（Provider 子树内）                  |
| 2   | `dangerouslyUseHTMLString`                      | 移除；content 纯文本，富文本走默认插槽                                                |
| 3   | `duration: 'notime'`                            | `duration: 0`                                                                         |
| 4   | `type: 'warn'` / `'error'`                      | `'warning'` / `'danger'`                                                              |
| 5   | `msg`（message）/ `message`（notification）字段 | `content`                                                                             |
| 6   | `appendTo` 自定义挂载点                         | 移除；固定 Teleport body                                                              |
| 7   | DOM class 判重                                  | `grouping: true` 队列合并计数（message: type+content；notification: +title+position） |
| 附  | `zIndex` / `offset` 自定义                      | 移除；overlay `nextZIndex()` 统一分配                                                 |
| 附  | `icon` 字符串图标名 / `onShow`                  | 移除；类型内置图标（alert 的 icon 收 FitIconData 对象）                               |
| 附  | message `type` 缺省 `'default'`                 | 缺省 `'info'`                                                                         |
| 附  | notification `visible` 受控字段                 | 移除；队列驱动 + 句柄 close()                                                         |

文档三页均含破坏性变更表；message/notification 文档首屏即「宿主显式挂载（必读）」。

## 内联图标清单

| 文件                                      | 内联数据                                          | 原因                                                                                             |
| ----------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| alert/icons.ts                            | success/warning/danger/info 四枚 FitIconData      | ui 未声明 icons 依赖（锁文件冻结）+ tsconfig.build rootDir=src 禁跨包相对导入（C03 先例 TS6059） |
| message/icons.ts                          | 同上四枚（message 前缀）                          | 同上                                                                                             |
| notification/icons.ts                     | 同上四枚（notification 前缀）                     | 同上                                                                                             |
| alert/message/notification 组件 `__close` | 内联关闭 SVG（M6 6l12 12M18 6L6 18，沿 tag 先例） | 装饰性单路径，无需图标模块                                                                       |

数据与 `@fit-internal/icons` 的 check/warning/danger/info 单图标模块逐字一致；公开图标消费路径待 Lead 协调（ADR-004§6）。

## 偏差与说明

1. **视觉阈值**：任务卡写「判定阈值 0」，实际沿用 testing 冻结 helper 常量 `VISUAL_MAX_DIFF_PIXEL_RATIO=0.002`（c04 先例，禁改公共 helper）。基准按 gallery-c08 分片 locator 截图，避免他任务分片漂移。
2. **测试夹具修复**：宿主「卸载清理计时器」用例原在测试体显式 unmount 后 afterEach 二次 unmount 同一 app，Vapor 运行时抛 suspense 错；修复为显式卸载前从 mounts 移除（断言不变）。
3. **e2e 时序加固**：Message 四类型用例首版批量点击后断言，慢浏览器下默认 3000ms 自动关闭先触发（3 败 1 flaky）；且首条 msg-open 默认 info 与 msg-info 断言叠加（2 元素）。修复：zIndex 断言后先 closeAll 清空，再逐类型点击后立即断言。终验 120/120 零 flaky。
4. **队列 API 导出路径**：包根仅导出 meta.exports（FitMessage/FitMessageHost/useMessage 等）；队列纯数据 API 经组件子路径 `@geniusmanyxh/fit-ui/message|notification` 导出（文档已据此表述）。
5. **门禁修复**：lint no-useless-spread 6 处（closeAll 改 id 快照、Map 直接遍历 keys）；typecheck noUncheckedIndexedAccess（splice 解构可选链、测试索引访问非空断言沿 tokens.test.ts 先例）。

## 测试证据（两轮自检）

### 第一轮（实现阶段，TDD）

- 红灯确认：5 测试文件先行写盘，`Failed to resolve import ../queue` 红灯。
- 定向单测：alert/message/notification 5 文件 **53/53 通过**（修复夹具双重卸载后）。
- 视觉基准目检：c08-light/dark.png 人工核对（Alert 矩阵/Message 徽标/Notification 卡片，明暗两套对比度正常）。

### 第二轮（终检，最终代码）

- 全量 `test:unit`：**37 文件 426 用例通过**（最终代码复跑 703.58s，EXIT=0；开发中期同规模跑亦 426/426）。
- `lint`：0 warnings 0 errors（357 文件）；`format:check`：461 文件全过；`typecheck`：0 错。
- `build:ui`：19 组件构建完成；`test:package` **48/48**（5 文件）；`test:treeshake` **8/8**。
- 源码复核：宿主 watch/timers/onScopeDispose、队列幂等与合并键、showClose 默认值优先级逐项核对。
- 工作区复核：`app.vue` 已还原；git status 仅余预期 44 新增 + 7 修改。

## 浏览器验证结果（真实浏览器，沙箱外，FIT_PLAYGROUND_PORT=5112 FIT_TEST_PORT=5332 FIT_GALLERY_TEST_PORT=5342）

| 类别   | 项目                                                              | 结果                                |
| ------ | ----------------------------------------------------------------- | ----------------------------------- |
| e2e    | chromium/firefox/webkit × desktop/laptop/tablet/mobile（12 项目） | **120/120 通过**（7.1m，零 flaky）  |
| a11y   | a11y-chromium：6 示例 × 明暗 + 入队动态 2 + 画廊明暗 2            | **16/16 通过**，零 serious/critical |
| visual | visual-chromium：c08-light/dark 基准生成 + 无更新比对             | **2/2 通过**                        |

覆盖：Alert 关闭计数/插槽；消息入队 Teleport/zIndex≥2001/四类型/closeAll/自动关闭(800ms)/常驻/grouping 计数 3/句柄；通知标题正文/onClick 与关闭互斥/4500ms 自动关闭/四象限堆叠/closeAll；明暗宿主 data-fit-theme 继承；画廊静态矩阵与主题切换。

## 风险与依赖

- 内联图标三处重复（12 枚），待 Lead 协调 icons 公开消费路径后收敛（ADR-004§6）。
- 宿主显式挂载为破坏性变更：迁移方未挂宿主时消息/通知静默不渲染（文档首屏必读 + 破坏性表已显著标注）。
- 模块级队列为全局单例（ADR-005 设计决策）：同页多应用共享队列；计时器归各宿主，卸载即清理。
- 默认 duration 自动关闭对 e2e 断言时序敏感，测试侧已用「点击即断言 + 先清空」规避；组件行为本身正确。

## 提交记录（09cfc86..HEAD）

| SHA        | 提交                                                                                               |
| ---------- | -------------------------------------------------------------------------------------------------- |
| `38733ba`  | feat(ui): FitAlert 静态提示组件（四语义/关闭自隐藏/图标插槽，TDD 5 条迁移用例）                    |
| `d9946a7`  | feat(ui): FitMessage 消息队列系统（纯数据队列/useMessage/显式宿主，TDD 8 条迁移用例+队列纯单测）   |
| `7cce80f`  | feat(ui): FitNotification 通知队列系统（四象限堆叠/onClick/grouping，TDD 6 条迁移用例+队列纯单测） |
| `7400d39`  | build(ui): 生成器再生成 19 组件入口产物并同步包导出（alert/message/notification 子路径）           |
| `022ed28`  | test(c08): 三浏览器功能/无障碍/视觉验收（e2e 120、a11y 16、visual 2）与画廊分片基准                |
| `a549598`  | docs(components): alert/message/notification 文档页（宿主显式挂载必读+破坏性变更表）               |
| （本提交） | docs(superpowers): C08 交付报告                                                                    |

未推送（按任务约束）；`app.vue` 临时接线未进入任何提交。

**READY_FOR_REVIEW**

## 修复记录（评审后，Lead 裁决：修 minor-2，minor-1 延后）

依据独立评审报告 `C08-review.md`（`99a3edb`，ACCEPTED，0 major / 2 minor）。

### minor-2：a11y 动态入队用例动画竞态（已修复，`776448b`）

- **修复方式**：`v2/tests/accessibility/components/c08.spec.ts` 将「消息入队后」「通知入队后」
  2 用例包入 `test.describe('动态入队')` 并 `test.use({ reducedMotion: 'reduce' })`。
  两方案中选 reducedMotion：组件已尊重 `prefers-reduced-motion`（message/notification 样式
  均有该 media query），动画被确定性禁用，axe 采样即终态；相比等待 `getAnimations()` 完成，
  不依赖动画启动时机，无残余竞态窗口。仅改本任务 spec，未动组件源码。
- **验证**（v2/ 内，浏览器沙箱外，FIT_PLAYGROUND_PORT=5112 FIT_TEST_PORT=5332 FIT_GALLERY_TEST_PORT=5342）：
  - `pnpm lint` 0 warnings 0 errors（357 文件）；`pnpm typecheck` 0 错；`pnpm format:check` 461 文件全过（改动文件先经 oxfmt）。
  - `pnpm test:a11y`（a11y-chromium）**连续两遍**：C08 规格 **两遍均 16/16 首跑通过、零重试零 flaky**
    （含修复的 2 例动态入队）。全项目第一遍 51 过 + 1 flaky（C03 规格，见下）；第二遍 **52/52 全过零 flaky**（58.0s）。
  - 画廊 `app.vue` 由本方临时接线 C08 分片（与评审复跑同法），跑完 `git checkout` 还原，未进入提交；三端口跑后确认无 LISTENING。
- **附带观察（提请 Lead，不在本任务修复范围）**：第一遍中 `c03.spec.ts` 亮色整页画廊扫描 1 例 flaky
  （color-contrast 3.79，采样到 C08 分片静态 `FitNotification` 的 240ms 入场动画中途混合色）。
  C03 规格整页扫描无任何等待，Lead 集成接线 C08 分片后该竞态会暴露；c03.spec.ts 不在 C08
  allowed_paths 内，未改动。建议 Lead 集成时统一处理（如 C03 规格同样启用 reducedMotion，或画廊分片静态摆拍禁动画）。

### minor-1：notification onClick 键盘不可达（延后）

Lead 裁决延后至 Q04 处理：任务卡与 ADR-005 未要求条目可聚焦，不构成契约违反；本次未改动。
