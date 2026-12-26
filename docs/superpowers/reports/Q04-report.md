# Q04 交付报告 — 无障碍全量审计、视觉回归补全与移动端兼容

- 任务：Q04（质量工程师，WCAG 2.2 AA + 视觉 + 移动端）
- 分支：`fit2/q04-quality`；worktree `.worktrees/q04`
- 基准 SHA：`d7f5e094983447212136e298233b2f6b442b13f5`（d7f5e09，阶段 6 启动提交）
- 最终 SHA：见第八节提交链（本报告为最后一笔提交，tip 即最终 SHA）
- 权威依据：任务卡 `docs/superpowers/tasks/Q04.md`、AGENTS.md、计划 13.4/13.5/13.6、
  ADR-002（测试契约）/ADR-004 §2（视觉基准所有权）/ADR-006（AI 无障碍契约）
- 状态：**READY_FOR_REVIEW**（缺陷 D1–D6 全部只立案交 Lead，未改任何组件/文档源码；
  a11y 10 例红、mobile 5 例红与立案一一对应，如实披露，见第六节）

## 一、完成内容

1. **a11y 全量审计**（`Q04-a11y-audit.md`）：全部已合并组件（基础 35 + AI 6）×
   明暗两主题、画廊/Playground 壳/docs 关键页的 axe 结果矩阵；手工核查项
   （对比度抽测、可见焦点、Dialog/Drawer 焦点圈闭与恢复、表单错误关联、
   Message/BubbleList live region、可点击图标可访问名称）全部程序化取证。
   新增 82 例：`tests/accessibility/components/q04-core.spec.ts`（59）、
   `q04-manual.spec.ts`（11）、`tests/accessibility/docs/q04-docs.spec.ts`（12）。
2. **视觉补全**：既有 36 张基准存在性核对 + SHA 复核零变化；新增 28 张基准
   （C01 分片缺口 6 + 交互控件状态 22），`pnpm test:visual` 59 例全绿。
3. **移动端专项**：`tests/e2e/mobile/q04-mobile.spec.ts`（12 用例 ×
   chromium/firefox/webkit-mobile-390 = 36 例）：触控目标尺寸（WCAG 2.2 2.5.8）、
   Dialog/Drawer 滚动锁与触控关闭、Select/Dropdown 触控展开收起、Table 横向滚动、
   Sender 输入布局与软键盘视口收缩模拟。31 过 / 5 败（败项全部为立案缺陷 D5/D6）。
4. **缺陷立案 6 项**（D1–D4 见审计报告 §5，D5/D6 见本报告第六节），全部附复现与证据。

## 二、修改范围（全部在任务卡 allowed_paths 内）

| 路径 | 内容 |
| --- | --- |
| `v2/tests/accessibility/components/q04-core.spec.ts` | 新增：基础组件逐示例 × 明暗 axe（59 例） |
| `v2/tests/accessibility/components/q04-manual.spec.ts` | 新增：手工核查项程序化取证（11 例） |
| `v2/tests/accessibility/docs/q04-docs.spec.ts` | 新增：docs 关键页 × 明暗（12 例） |
| `v2/tests/visual/components/q04-c01.spec.ts` | 新增：C01 分片 Button/Icon/Divider 明暗（6 例） |
| `v2/tests/visual/components/q04-states.spec.ts` | 新增：交互控件状态基准（22 例） |
| `v2/tests/visual/__snapshots__/visual-chromium/q04-*.png` | 新增 28 张基准（冻结模板落盘） |
| `v2/tests/e2e/mobile/q04-mobile.spec.ts` | 新增：移动端专项（12 用例） |
| `docs/superpowers/reports/Q04-a11y-audit.md`、`Q04-report.md` | 审计报告与本报告 |
| `v2/gate-logs/q04-*.log`、`q04-*.sha`、`q04-evidence/*.log` | 本任务门禁证据（AGENTS §7 例外，`git add -f`） |

冻结区零改动核验：`git diff d7f5e09 -- v2/packages v2/internal v2/apps v2/tests/fixtures
playwright.config.ts pnpm-lock.yaml package.json` 为空；既有 36 张视觉基准 SHA 36/36 OK
（`gate-logs/q04-visual-baseline-check.log`）；未新增画廊分片、未触碰 app.vue。

## 三、测试证据（实际命令 + 结果；日志 `v2/gate-logs/`）

浏览器测试均沙箱外、显式 `FIT_TEST_PORT=5367 FIT_GALLERY_TEST_PORT=5377`、
跑前 netstat 确认端口无 LISTENING、同 worktree 串行；docs preview 5379（偏差见第十节）。

| 门禁 | 命令（v2/ 内） | 结果 | 日志 |
| --- | --- | --- | --- |
| a11y 全量 | `pnpm test:a11y` | **284 过 / 10 败（10.8m）**；10 败 = D1×6 + D2×2 + D3×2，既有 212 例全回归通过 | q04-a11y-final.log |
| a11y 首跑/修复 | 同上 / 定向复跑 | 277 过 17 败 → 修测试后定向 18 过 5 败（均为立案项） | q04-a11y.log、q04-a11y-fix1.log |
| visual 首跑 | `pnpm test:visual` | 31 过 / 28 败（全部为 missing 快照自动落盘，非渲染差异） | q04-visual.log |
| visual 复跑 | `pnpm test:visual` | **59 过 / 0 败（2.2m）**，threshold:0 无抖动 | q04-visual-rerun.log |
| 既有基准复核 | `sha256sum -c q04-visual-baseline-before.sha` | **36/36 OK**（新增后 64 张清单见 after.sha） | q04-visual-baseline-check.log |
| mobile 首跑 | `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-mobile-390 --project=firefox-mobile-390 --project=webkit-mobile-390 'e2e/mobile/q04'` | 23 过 / 13 败（含 3 处测试 bug，见第五节） | q04-mobile.log |
| mobile 终跑 | 同上 | **31 过 / 5 败（2.8m）**；5 败 = D5×2（webkit Select/Dropdown）+ D6×3（Table×3 浏览器） | q04-mobile-final.log |
| test:unit | `pnpm test:unit` | **992 过 / 0 败**（70 文件，12.0m，与基线一致） | q04-unit.log |
| test:package | `pnpm test:package` | **48 过 / 0 败**（5 文件，60.7s） | q04-package.log |
| test:treeshake | `pnpm test:treeshake` | **11 过 / 0 败**（2 文件，5.8m） | q04-treeshake.log |
| lint | `pnpm lint` | **0 warnings / 0 errors**（652 文件） | q04-lint.log |
| format:check | `pnpm format:check` | **全部通过**（804 文件） | q04-format.log |
| typecheck | `pnpm typecheck` | **通过**（vue-tsc 无错误输出，退出码 0） | q04-typecheck.log |

日志尾部 `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL Command "playwright" not found` 为
pnpm 递归 exec 在失败退出码后的 Windows shim 伪影（A03 报告第 79 行先例），以测试摘要行为准。
失败现场 error-context 归档 `gate-logs/q04-evidence/*.log`（a11y 10 份 + mobile 5 份）。

## 四、视觉覆盖核对表（组件 × 主题 × 状态）

既有 36 张（禁改，SHA 复核零变化）：

| 基准 | 覆盖 | light | dark |
| --- | --- | --- | --- |
| gallery / playground 整页 | 画廊整页 + playground 壳 | ✅ | ✅ |
| c02-{avatar,badge,progress,tag} | Avatar/Badge/Progress/Tag 分片 | ✅ | ✅ |
| c03 | Card/ConfigProvider/Empty/Result/Skeleton 分片 | ✅ | ✅ |
| c04 | Checkbox/Radio/Switch/Form 分片（含静态状态矩阵） | ✅ | ✅ |
| c05 | Input/InputNumber/Textarea 分片（含状态 × 尺寸） | ✅ | ✅ |
| c06 / c07 / c08 | Dialog/Drawer/Loading；Tooltip/Popover/Dropdown；Alert/Message/Notification | ✅ | ✅ |
| c09 / c10 / c11 | Table/Pagination；Tabs/Menu/Breadcrumb；Select/CodeBlock | ✅ | ✅ |
| a01 / a02 / a03 | Markdown/Bubble；Sender/Prompts；BubbleList/Chat | ✅ | ✅ |

缺口核对结论：C01（Button/Icon/Divider）此前仅有整页覆盖、无分片级基准 → 本次补齐；
交互控件动态状态（Hover/Focus）与独立 Disabled -section 此前无专项基准 → 本次补齐。

新增 28 张（`q04-` 前缀，冻结模板 `__snapshots__/visual-chromium/`）：

| 基准组 | 场景 | light | dark |
| --- | --- | --- | --- |
| q04-c01-{button,icon,divider}（6） | C01 分片三个代表性 section | ✅ | ✅ |
| q04-state-button-{hover,focus,disabled}（6） | Button 动态/禁用态 | ✅ | ✅ |
| q04-state-input-{hover,focus,disabled}（6） | Input 动态/禁用态 | ✅ | ✅ |
| q04-state-checkbox-disabled（2） | Checkbox 状态 × 尺寸 section | ✅ | ✅ |
| q04-state-switch-disabled（2） | Switch 状态 × 尺寸 section | ✅ | ✅ |
| q04-state-select-{focus,disabled}（4） | Select 聚焦/禁用 | ✅ | ✅ |
| q04-state-textarea-focus（2） | Textarea 聚焦 | ✅ | ✅ |

状态基准复用既有画廊分片（c01/c04/c05/c11）驱动，未新增 q04 分片、未改 app.vue
（任务卡"如需"分支不触发，Lead 无需接线）。截图取控件所在 section（padding 容纳焦点环），
threshold:0 + 全局比例阈值（未放宽）。遗留缺口（minor，供 Lead 排期）：
Radio/Checkbox/Switch 的 hover/focus 单控件基准未逐一新增（静态分片图已含其状态矩阵，
焦点可见性另由 a11y 手工核查覆盖）。

## 五、移动端结果（390×844 × 3 浏览器，spec 级 hasTouch:true）

| 用例 | chromium | firefox | webkit |
| --- | --- | --- | --- |
| 触控目标尺寸 button/sizes、tag/closable、pagination/basic、select/basic、sender/basic、dialog 打开态（6） | ✅ | ✅ | ✅ |
| Dialog / Drawer 滚动锁定与触控关闭（2） | ✅ | ✅ | ✅ |
| Select / Dropdown 触控展开选择与外部点击收起（2） | ✅ | ✅ | ❌ D5×2 |
| Table 横向滚动且页面无水平溢出（1） | ❌ D6 | ❌ D6 | ❌ D6 |
| Sender 输入布局与软键盘视口收缩模拟（1） | ✅ | ✅ | ✅ |
| 合计 | 11/1 | 11/1 | 9/3 |

**WCAG 2.2 2.5.8 触控目标尺寸：三浏览器全部通过，无违规**（≥24×24 或间距豁免，
嵌套交互元素只计最外层）。非 390 视口按设计跳过（spec 级 test.skip，仅 mobile-390
项目执行，非规避失败）。

首跑 13 败定性（gate-logs/q04-mobile.log）——3 处测试 bug 已修（只改测试，未动组件）：

1. Dialog/Drawer 滚动锁（6 败）：锁合约为 `body overflow:hidden`（既有 e2e/c06 口径），
   阻止用户滚动但不约束程序化 `window.scrollTo`——删除锁定期间 scrollTo 断言，
   保留滚轮断言与关闭后 scrollTo 恢复断言（断言语义未放松）。
2. Select 外部收起（chromium/firefox 2 败）：原 tap 目标 select-basic-state 被展开的
   dropdown 遮挡拦截 pointer events——改 tap 页头标题（真正裸露的非交互区域）。
3. Table（3 败）：原选排序表仅 2 列（110+110=220 < 342）本就不溢出，属选错表——
   改选合并表（4 列声明宽 56+110+100+110=376 > 342）；改后仍不溢出，确认为真实缺陷 D6。

环境事件披露：修 bug 后第一次重跑在 chromium→firefox 交接处卡死
（chrome-headless-shell 空转 ~670s CPU，runner 无进展），停止该次运行并清理进程树后
复跑一次通过交接，2.8m 正常跑完；判定为一次性环境异常，非用例问题（终跑日志完整）。

## 六、缺陷立案清单（禁改源码，全部交 Lead 处置）

D1–D4 详情（复现命令、axe 证据 HTML、修复建议）见 `Q04-a11y-audit.md` §5，摘要：

| 编号 | 级别 | 归属 | 摘要 | 影响用例 |
| --- | --- | --- | --- | --- |
| D1 | serious | 组件 FitProgress | role=progressbar 无可访问名称（aria-progressbar-name，wcag2a 4.1.2），14 种形态均缺名 | a11y 6 例（progress×3 示例×明暗） |
| D2 | serious | docs 主题 | 首页 hero 主按钮 #ffffff/#14b8a6 对比度 2.48 < 4.5 | a11y 2 例（首页明暗） |
| D3 | serious | docs 主题 | light 表格内联 code #0f766e/#e7e9ec 对比度 4.49 < 4.5 | a11y 2 例（Button 文档页/AI 总览 light） |
| D4 | serious | docs 演示壳 | loading 占位文本对比度 3.1（light）/3.19（dark）< 4.5；稳定态扫描已按 c02 先例等待 loading 结束，中间态缺陷仍立案 | 不计红（口径见审计报告 §1.3） |

### D5（major·组件）WebKit 触控点击外部区域无法收起非模态浮层

- 归属：`v2/packages/ui/src/popover/use-outside-close.ts:29`——外部收起仅监听
  `document 'click'`；WebKit（iOS Safari 同源行为）对**非交互元素**的触控 tap
  不合成 click 事件 → 外部收起永不触发。影响共用该栈的 Popover/Dropdown/Select。
- 复现：mobile 终跑命令（第三节）webkit-mobile-390 项目；或 iOS Safari 打开
  `/demo/core/dropdown/basic`，tap 触发器展开菜单后 tap 正文文本——菜单不收起。
- 证据：`gate-logs/q04-mobile-final.log`（webkit Select/Dropdown 各 2 次尝试均
  tap 成功、浮层保持 visible 至 5s 超时）；现场 `gate-logs/q04-evidence/mobile-Select-webkit.log`、
  `mobile-Dropdown-webkit.log`。chromium/firefox 同用例通过（触控 tap 合成 click）。
- 修复建议：外部收起补充 `pointerdown`（或 touchend）监听与 click 并存去重；
  属组件级修复，禁改约束下保持测试红（2 例）。

### D6（major·组件）FitTable 非 fit 布局列宽契约在窄视口失守，横向滚动不生效

- 归属：`v2/packages/ui/src/table/table.vue`（colgroup col 承载 width/minWidth）+
  `style/index.css`（根 overflow:auto，table width:100%，只有 `is-fit` 才
  table-layout:fixed）。auto 布局下浏览器把 col width 当建议值可压缩、
  col min-width 支持不一：实测合并表声明列宽 56/110/100/110（和 376 > 容器 340），
  chromium/firefox 实测 `[49,110,100,81]`（width 列被压缩），webkit 实测
  `[56,87,87,110]`（minWidth 列被压缩）——三浏览器 table 均被压回 340px，
  `scrollWidth === clientWidth`，横向滚动永不出现；`minWidth`（types.ts:32
  「最小列宽」契约）在 webkit 失守，`width` 在 chromium/firefox 失守。
- 复现：mobile 终跑命令 Table 用例（3 浏览器全红）；或 390px 视口打开
  `/demo/core/table/advanced` 观察合并表列宽被压缩、无横向滚动条。
- 证据：`gate-logs/q04-mobile-final.log`（断言消息携带实测列宽与容器宽）；
  现场 `gate-logs/q04-evidence/mobile-table-{chromium,firefox,webkit}.log`。
  既有单测仅断言样式落到 col（jsdom 无布局，table.test.ts:707），故单测绿不掩盖此缺陷。
- 修复建议：声明列宽合计超出容器时为 table 元素设置 min-width（列宽合计）使
  overflow:auto 真正生效，或文档明确 auto 布局列宽为建议值并提供滚动模式；
  属组件级修复，禁改约束下保持测试红（3 例）。

## 七、风险与依赖

1. **a11y 门禁 10 红 / mobile 门禁 5 红为立案缺陷所致**（任务卡"全绿"验收与"禁改组件
   源码"冲突时按任务卡立案条款执行）；Lead 修复 D1/D2/D3/D5/D6 后对应 15 例应转绿，
   无需改测试。D4 为加载中间态缺陷，稳定态口径下不计红。
2. 视觉新增 28 张基准为本机 chromium 生成（冻结环境：关动画/等字体/固定视口），
   跨平台渲染差异由全局比例阈值兜底（threshold:0 未放宽）。
3. docs 扫描口径：演示 iframe 跨源不在 axe 范围（iframe 内示例已由 playground 逐示例
   覆盖）；loading 中间态独立立案 D4。
4. 移动端软键盘为视口收缩模拟（390×500），真实软键盘行为（visualViewport/resize 时序）
   不在 CI 可模拟范围，真机验证建议 Lead 排期抽查。

## 八、提交记录（Conventional Commits 中文，d7f5e09..HEAD）

| 提交 | 标题 | 内容 |
| --- | --- | --- |
| `afd7c3a78c46b4f1f30ad2d2babc55f68020a139` | test(accessibility): Q04 全量审计新增82例与axe证据归档（D1-D4立案保持红） | q04-core/q04-manual/q04-docs 三 spec + a11y 日志×3 + 失败现场×10 |
| `1c85a9d1b1bc50e0a9847a4b21a09a63bcd94c09` | test(visual): Q04 补齐C01分片与交互状态基准28张（既有36张SHA零变化，59例全绿） | q04-c01/q04-states 两 spec + 28 张基准 + visual 日志×3 + SHA 清单×2 |
| `9a22f9a84e666599ee103fca93f94e4cef1e7ddc` | test(e2e): Q04 移动端390px专项36例（触控尺寸三浏览器全过，D5/D6立案保持红） | q04-mobile.spec.ts + mobile 日志×2 + 失败现场×5 |
| 本报告提交（分支 tip，即最终 SHA） | docs(reports): Q04 交付报告与无障碍审计报告（门禁证据与提交链落盘） | 两份报告 + unit/package/treeshake/lint/format/typecheck 六门禁日志 |

## 九、两轮自检

**第一轮（任务卡逐项核对）**：交付项 1–5 对照——审计矩阵覆盖全部已合并组件×明暗
（含画廊/壳/docs）✅；手工核查项清单全部程序化取证 ✅；视觉既有基准存在性核对+SHA
零变化、交互状态基准新增 ✅；移动端 5 类场景×3 浏览器 ✅；报告含矩阵/核对表/移动端
结果/立案清单/自检 ✅。修改范围核验：第二节冻结区 diff 为空；无删测试/跳过/放宽
断言/批量更新快照（首跑 28 败均为 missing 自动落盘，复跑裸跑全绿）；mobile 测试 bug
修复仅调整错误断言目标/选表，语义未放松（第五节逐条说明）。

**第二轮（门禁复跑）**：a11y 全量 284/10（失败与立案一一对应，无未解释失败）；
visual 裸跑 59/0 + 既有基准 SHA 36/36 OK；mobile 终跑 31/5（失败=D5×2+D6×3，
无未解释失败）；unit 992/0、package 48/0、treeshake 11/0、lint 0 错、
format:check 全通过、typecheck 通过（第三节表）；
收工前 netstat 复查测试端口无 LISTENING 残留、无遗留浏览器进程。

## 十、偏差与遗留

1. **docs preview 端口 5379**：阶段 6 端口表未分配 docs preview 端口，沿用 D03 用
   5356 的先例自取 5379（表外未分配端口），已在审计报告披露。
2. **mobile 非 390 视口设计性跳过**：spec 级 test.skip 仅 mobile-390 执行，
   桌面/平板视口跑移动端专项无意义，非规避失败。
3. **视觉状态基准复用既有分片**：未新增 q04 画廊分片（任务卡"如需"不触发），
   Lead 无需接线 app.vue。
4. **docs loading 稳定态等待**：按 c02 先例等演示离开 loading 中间态后扫描；
   中间态对比度缺陷独立立案 D4，不因等待口径而豁免。
5. **D5/D6 保持红**：移动端"3 浏览器全绿"验收未达成，缺口为组件缺陷立案
   （major×2），修复归属 Lead/组件智能体。
6. **mobile 重跑环境事件**：一次 chromium→firefox 交接卡死（一次性环境异常），
   清理后复跑正常，详见第五节。
7. **证据归档口径**：error-context 原为 .md，按 AGENTS §7 仅 *.log/*.sha 可入库，
   已复制为同名 .log 归档（内容未改）。
