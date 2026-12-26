# R01 独立评审报告 — 迁移指南 / 破坏性变更清单 / Changesets / docs e2e

## 一、评审信息

- 评审对象：R01 发布准备任务（分支 `fit2/r01-release`，worktree `.worktrees/r01`）
- 评审区间：base `d7f5e09` → tip `d2d8c79`（2 提交：`51f78fc` 交付主体 + `d2d8c79` 交付报告）
- 评审角色：独立代码评审代理（未修改任何源码/测试/配置，仅新增本报告）
- 评审日期：2026-12-26
- 依据：任务卡 `docs/superpowers/tasks/R01.md`、AGENTS.md、计划 16.2/16.3、
  Q01 权威矩阵（332 条）、Lead 已知裁决（BC-34 过时 / 矩阵 #3#4 改判 /
  fit-ai 版本线 / icons 维持自备）

## 二、评审结论

**ACCEPTED_WITH_MINOR**

- major：**0 项**。
- minor：**2 项**（均为文档完备性/标注问题，不阻塞合并，建议 Lead 随
  BC-34 订正一并处理）。
- 已知待 Lead 订正项（按 Lead 裁决核实材料，不重复立案）：4 组，见 §六。
- 冻结文件零 diff、allowed_paths 无越界、gate-logs 归档符合 AGENTS §7 例外。
- 复跑抽检全绿：changeset status ✓ / docs:build ✓ / docs e2e r01.spec
  **48/48**（12 项目 × 4 用例）/ unit **992 passed**（见 §八）。

## 三、minor 问题（带证据）

### MINOR-1：Dialog `close(reason)` 枚举不完整（漏 confirm/cancel）

- 位置：`docs/superpowers/reports/R01-breaking-changes.md` L296-297（BC-35
  「close-button / overlay / escape」）；`v2/apps/docs/guide/migration.md`
  L120-121（同样只列三种 reason）。
- 代码事实：`v2/packages/ui/src/dialog/types.ts` L2
  `FitDialogCloseReason = 'close-button' | 'overlay' | 'escape' | 'confirm' | 'cancel'`；
  `dialog.vue` L107-112 footer 确定/取消按钮 `emit('confirm'/'cancel')` 后
  `requestClose('confirm'/'cancel')`，即 close 事件实际会携带这两种 reason。
- 影响：依赖 `close(reason)` 分支处理的迁移者按清单枚举会漏掉 footer 按钮
  来源；属文档完备性缺口，非行为误述。建议在 BC-35 与迁移指南补全五种 reason。

### MINOR-2：报告 §5.1 changeset status 命令标注与输出形态不符

- 位置：`docs/superpowers/reports/R01-report.md` L82-91：命令写
  `pnpm exec changeset status`，但引文含 `-> 2.0.0-alpha.1` 版本箭头与
  changeset 文件行，该形态为 `--verbose` 输出。
- 复核：本评审 plain `changeset status` 输出版本包列表（无版本箭头，exit=0）；
  `changeset status --verbose` 输出与 `v2/gate-logs/R01-changeset-status.log`
  逐字一致（exit=0）。证据真实、仅命令标注缺 `--verbose`，建议订正标注。

### 观察项（不计 minor）

- BC-12 标题沿矩阵 G-2 将 `link` 归「纯移除」，正文同时给出
  `variant="text"/"ghost"` 替代（矩阵 §二.2#6 同口径）；分类口径与矩阵一致，
  不立案。
- `.changeset/config.json` `$schema` 指向 `@changesets/config@4.1.0`，与
  lockfile 实际安装版本一致（`node_modules/.pnpm/@changesets+config@4.1.0`），
  非问题。

## 四、迁移指南与 43 导出映射核对

1. **14 行映射表**：`migration.md` L86-101 与计划 16.3 权威表
   （计划 L2030-2045）**逐行逐字一致**（FButton/FModal/FToolTip、type→color、
   plain/text→variant、size 三档、.f-_→.fit-_、--f-_→--fit-_、Vapor 应用、
   CJS→ESM、手动全局样式→自动关联），且每行均有代码对照小节展开。
2. **43 导出覆盖表**（migration.md L305-349）：与 1.x 基线
   `H:/MyCodeSpace/FitUI/packages/fit-ui/src/components.ts`（42 个 export 行，
   L40 一行双导出 FDropdownMenu/FDropdownItem，合计 **43 个名字**）逐一对应，
   无遗漏无多报；43 个新名字全部在 `v2/packages/ui/src/index.ts` 实际导出
   （生成器产物，L2-L71 逐行核对）；特例 FModal→FitDialog（index.ts L20）、
   FToolTip→FitTooltip（L70）与矩阵 §一 行号一致（抽查 L10 FitButton、
   L20 FitDialog、L70 FitTooltip 均命中）。
3. **锚点与链接可达（dist 实测）**：`dist/guide/migration.html` 含
   `id="公开导出覆盖核对表-43-项"`；`dist/changelog/index.html` 含
   `href="/guide/migration.html#公开导出覆盖核对表-43-项"` 与
   `#已知破坏性变更`，链接真实可达。
4. **C02/C03 改判建议证据属实**：
   - 矩阵 §二.7#6「text inside → 等价」，但 `progress.vue` L109
     `v-if="showText && textInside"`（旧独立生效）——实质行为差异，
     BC-23 按报告收录正确，支持 Lead「破坏替代」改判。
   - 矩阵 §二.10#3「type variants → 等价」，但 `skeleton.vue` L74-75
     `type === 'custom'` 渲染默认插槽（旧为 text 别名）、L66-71 `image` 为
     头像+图片占位；`skeleton/style/index.css` L23-44 Item 尺寸走 tokens
     （p 高 `--fit-space-16`、h3 高 20、宽 100%）——BC-25 收录正确，支持改判+补行。
5. **icons 节**（migration.md L358-406）：按 Lead 裁决「维持自备 FitIconData」
   落盘，两种消费方式（`:icon` 对象 / `registerIcons`+`name`）与
   `icon/types.ts` L15-17 一致；公开数据集留待 minor 决策已标注。

## 五、BC-01~62 抽样核对表（22 条，全部属实）

| BC | 断言摘要 | 代码证据（file:line） | 判定 |
| --- | --- | --- | --- |
| BC-03 | 仅 ESM，无 require 条件 | `packages/ui/package.json` L8 `"type": "module"`；全文无 `require` 条件 | ✓ |
| BC-08 | 43 导出 F*→Fit* 含两特例 | 1.x `components.ts` 43 名 ↔ `ui/src/index.ts` L2-L71 全命中 | ✓ |
| BC-12 | button circle/round/link 移除 | `button/types.ts` 无三 prop（仅 L12 type 等） | ✓ |
| BC-13 | nativeType→type | `button/types.ts` L12 `type?: 'button'\|'submit'\|'reset'` | ✓ |
| BC-14 | icon 对象/注册表 | `icon/types.ts` L15 `icon?: FitIconData`、L17 `name?: string` | ✓ |
| BC-15 | color 移除、currentColor | `icon/types.ts` 无 color；`icon/style/index.css` L10 `fill: currentColor` | ✓ |
| BC-16 | spin 移除 | `icon/types.ts` 无 spin | ✓ |
| BC-17 | divider content 移除、lineStyle | `divider/types.ts` L6 lineStyle，无 content prop | ✓ |
| BC-18/19 | tag customColor；bgColor/textColor/borderColor/close 插槽移除 | `tag/types.ts` L22 customColor、L6 label；`tag.vue` L84-87 仅 icon/default 插槽、L90 内置关闭按钮 | ✓ |
| BC-21/22 | badge isDot；max 仅数值 | `badge/types.ts` L8/L10；`badge.vue` L22 `typeof value === 'number' && value > max`，L21 注释 0 照常显示 | ✓ |
| BC-23 | textInside 受 showText 约束；dashboard 270°；轨道默认 token | `progress.vue` L109、L41-57、L36 `backgroundColor ?? 'var(--fit-color-border)'` | ✓ |
| BC-25 | skeleton custom/image 语义、Item tokens | `skeleton.vue` L66-75；`skeleton/style/index.css` L23-44 | ✓ |
| BC-27 | switch 原生 button role=switch | `switch.vue` L102-105 | ✓ |
| BC-28 | resetFields 快照恢复 | `form-item.vue` L84 structuredClone、L90 initialValue、L126 恢复；`form.vue` L78 resetFields | ✓ |
| BC-32 | input status/describedBy | `input/types.ts` L20 status、L40 describedBy | ✓ |
| BC-35 | dialog v-model:open + close(reason) | `dialog/types.ts` L2/L4；`dialog.vue` L40/L100 | ✓（reason 枚举不全→MINOR-1） |
| BC-36 | drawer sm/md/lg，默认 md=500px | `drawer/types.ts` L7「sm=300/md=500/lg=700」、L14-15 | ✓ |
| BC-38 | tooltip placement 默认 top | `tooltip/types.ts` L15-16；`tooltip.vue` L10 `placement = 'top'` | ✓ |
| BC-41/42 | dropdown 默认 click、teleport true、ARIA menu | `dropdown.vue` L12 `trigger = 'click'`、L16 `teleport = true`、L249 `aria-haspopup="menu"`；`dropdown-item.vue` L31 `role="menuitem"` | ✓ |
| BC-44/45 | message content/duration:0/type 默认 info/grouping | `message/types.ts` L4/L7/L11/L15；`message.vue` L8 `type = 'info'` | ✓ |
| BC-47/48 | table default 插槽；rowKey WeakMap+DEV 告警 | `table.vue` L364 无名插槽（row/column/index）；`row-key.ts` L10 WeakMap、L23-26 DEV 告警一次 | ✓ |
| BC-52/54/55 | menu 项原生 button；tabs modelValue/name/tab-click/change；type 仅 line/card | `menu-item.vue` L35 `<button`；`tabs/types.ts` L10 name、L26 modelValue；`tabs.vue` L21-23 emits；`tabs/types.ts` L5 | ✓ |
| BC-57 | select 清空悬停显示 | `select.vue` L66-67 hovering/focused；`select/__tests__/select.test.ts` L149-155「悬停显示清空按钮」 | ✓ |
| BC-58 | select remote 等 11 props 移除 | `select/types.ts` 无 remote/allowCreate/collapseTags/popperClass/tagType/reserveKeyword 任一 | ✓ |
| BC-59/60 | code-block language、theme 移除、role=status | `code-block/types.ts` L4/L9/L13；`code-block.vue` L103 `role="status"` | ✓ |
| BC-62 | ConfigProvider 五 props；useTheme 未公开 | `config-provider/types.ts` L6-L14；`ui/src/index.ts` 无 useTheme/createThemeInitScript 导出 | ✓ |

分类判定：抽查各条「破坏替代/改名/纯移除/行为变化（缺陷修正型）」标注与
代码事实一致；BC-33/49 等缺陷修正型行为变更已如实标注旧行为为缺陷。
对照矩阵全部「破坏替代」行与 diff，未发现漏报的明显破坏项。

## 六、已知待 Lead 订正项（核实材料，不重复立案）

1. **BC-34 已过时（textarea 原生 maxlength/minlength 已恢复）**——核实属实：
   - 修复提交 `ea495b5`（2026-12-24，`fix(ui): FitTextarea 恢复原生
     maxlength/minlength 绑定…`），`git merge-base --is-ancestor ea495b5
     d7f5e09` 通过（**早于 R01 base**，R01 汇总时即为过时信息）。
   - 三处一致：`v2/packages/ui/src/textarea/textarea.vue` L190-191
     `:maxlength`/`:minlength` 原生绑定；`textarea/__tests__/textarea.test.ts`
     L101-113「maxlength/minlength 绑定原生 textarea」单测（getAttribute +
     el.maxLength/minLength 双断言）；`v2/apps/docs/components/textarea.md`
     L6/L69-70 明示原生硬限制。
   - 矩阵 §二.18#7「maxlength and word limit → 等价」在恢复后**重新正确**。
   - 待 Lead 订正位置：`R01-breaking-changes.md` BC-34（L284-290）+ §五.6
     （L542-544）；`R01-report.md` L64-65（§四「1 条留 Lead 决策」）及 §七.4
     （L244-245）。订正后 BC 总数 62→61 需同步（清单统计、migration.md
     L471-474、changelog L61-62、changeset 正文 BC-01~62 表述）。
2. **矩阵 #3/#4 改判**（C02 textInside / C03 skeleton）：证据属实（见 §四.4），
   矩阵改判「破坏替代」+补行由 Lead 执行。其余 11 条差异按报告补录接受；
   差异清单 §五.1~13 完整，抽查 #2（矩阵 tag 10 行无 bgColor 等行）、
   #6（矩阵 textarea 16 行无原生约束行）、#7（矩阵 loading 仅 4 条组件用例）
   均与矩阵实际内容相符。
3. **fit-ai 版本线**：两包 `package.json` L3 均仍 `2.0.0-alpha.0`（R01 未改，
   符合禁令）；报告 §5.2 方案 1+2+3（ai→1.0.0-alpha.0 + 可选 peer
   `@geniusmanyxh/fit-ui ^2.0.0-alpha.1` + peerDependenciesMeta optional）
   材料齐备，合并后 Lead 执行。changelog L22-27 info 框已如实披露。
4. **icons 维持自备**：报告 §5.3 建议已被 Lead 采纳，迁移指南已按裁决落盘；
   ADR-004 §6 补记由 Lead 落盘。

## 七、changeset / e2e / G-2 G-3 审查

### 7.1 Changesets

- `config.json`：baseBranch `fit2/integration` ✓；ignore 13 个 private
  包/应用/夹具（与 workspace 实际包清单一致）✓；`privatePackages:
  { version: false, tag: false }` ✓；`changelog: false`（发布说明由文档站
  人工维护，报告已说明）✓；`commit: false` ✓。
- `pre.json`：`{ mode: "pre", tag: "alpha" }` 符合计划 16.2 预发布线 ✓。
- 两 changeset 均 major + `BREAKING CHANGE` 摘要：fit-ui 摘要覆盖环境/词表/
  样式/图标/反馈/拆分七类并链接 BC 清单与迁移指南；fit-ai 摘要覆盖独立线/
  六组件/Core 隔离/消费方式，质量良好。
- 未执行 version/publish：两包 version 仍 `2.0.0-alpha.0`，diff 不含两包
  package.json ✓。`changeset status` plain 与 `--verbose` 复跑均 exit=0，
  verbose 输出与归档日志逐字一致（fit-ai→2.0.0-alpha.1 与计划差异已立案，
  见 §六.3）。

### 7.2 r01.spec.ts 断言质量（真实断言，非摆设）

- 迁移页：h1 + 侧栏入口 href 正则 `/^\/guide\/migration(\.html)?$/`（SSR/
  水合两形态，attempt1 修正合理）+ 8 个 h2 章节 + 16.3 关键行文本 +
  **覆盖表 `tbody tr` 恰 43 行**（L131-132，机器验证核心交付）。
- changelog：导航入口 href + 占位声明负断言 + 基础/AI 两 h3 + 版本字符串 +
  迁移指南链接 + 破坏性变更披露（L144-156）。
- 复制：chromium 授予权限后**读真实剪贴板**比对 `pnpm add
  @geniusmanyxh/fit-ui`；firefox/webkit 注入 writeText 记录桩比对；
  copied 态进入 + 2s 复位双向断言（L159-179）。
- 分类隔离：基础侧栏含 FitConfigProvider 且不含 FitAi、全部 href 不以
  /ai/ 开头；AI 侧栏反向断言（L181-199），遍历真实 href 非抽样。
- preview 5379 自起自清：端口先查占用、Windows `taskkill /T /F` 连子进程
  清理（L53-62）；未改 playwright 配置；无 --update-snapshots。

### 7.3 G-2 纯移除与 G-3 披露完整性

- G-2 五项（button circle/round/link、icon spin、divider content）→
  BC-12/16/17 逐项收录；迁移指南「纯移除能力」warning 框（L487-491）集中
  披露并额外覆盖 Tabs border-card/tabPosition、Select 远程搜索；link 的
  variant 替代在映射节明示。完整。
- G-3 两项（Select 清空常驻→悬停、CodeBlock lang→language/theme 移除）→
  BC-57/59 收录，代码证据属实（见 §五表）。完整。

## 八、复跑结果（独立抽检，Lead 已全量复跑全绿）

环境：cwd `H:/MyCodeSpace/FitUI/.worktrees/r01/v2`，
`LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 FIT_TEST_PORT=5368
FIT_GALLERY_TEST_PORT=5378`，浏览器测试沙箱外执行；
错峰确认：`lead-q03-fix.log` 含完成标记 `Q03_FIX_FAIL=0`（END
2026-12-26T13:52:53，Q03 修复复跑全绿）；本评审 r01.spec 为 docs 功能用例
（非 perf），与 Q03 收尾窗口短暂并行，双方结果均绿，无负载敏感影响。
docs preview 5379 由 spec 自起自清，评审未另占。

| 门禁 | 命令 | 结果 |
| --- | --- | --- |
| changeset status | `pnpm changeset status`（plain）+ `pnpm exec changeset status --verbose` | 均 exit=0；verbose 与归档日志逐字一致（两包 major） |
| docs:build | `pnpm docs:build` | ✓ build complete（见下方注） |
| docs e2e 定向 | `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts 'tests/e2e/docs/r01.spec.ts'`（全 12 项目） | **48 passed (3.5m)**，exit=0 |
| unit | `pnpm test:unit` | 首跑 932 passed/66 文件 + 4 个 worker 启动超时（exit=1，环境负载型，见注）；**全量重跑 992 passed（70 文件），exit=0**（15.3m） |

注 1：docs:build 首次误用 `--filter @fit/docs`（无匹配，exit=0 但未构建），
已用根脚本 `pnpm docs:build`（`--filter @fit-apps/docs`）重跑为准
（build complete in 16.79s）；e2e global-setup 亦独立构建 docs 产物（15.3s）
后全绿。
注 2：unit 首跑 4 个文件（tests/unit/theme/tokens、tests/unit/ai-mock、
tests/unit/docs-api-check/check-api、packages/ai/src/markdown/link-target）
因 `[vitest-pool]: Failed to start forks worker … Timeout waiting for worker
to respond` 未执行（当时兄弟 worktree 浏览器矩阵并行，node×27/chrome×19、
CPU 68%，environment 累计 1751s 而 tests 仅 9.8s，典型资源饥饿特征；与
Q01 §四 O-3 已知高负载观察项同类）。已收集用例 932 全过、无产品断言失败；
全量重跑 992/992 全绿闭环，**非 R01 缺陷**。
复跑日志：`C:/Users/16245/AppData/Local/Temp/fitui-r01-review/r01-gate.log`。
Lead 全量参考：docs e2e 372/372（25.6m）、unit 992、docs:build ✓、
changeset status ✓（`lead-r01-rerun.log`）。

## 九、冻结 / 越界 / gate-logs 扫描

- diff 共 16 文件（+2960/-22）：migration.md、changelog/index.md、
  .changeset×4、r01.spec.ts、R01-report.md、R01-breaking-changes.md、
  gate-logs/R01-*.log×7。
- **冻结零 diff**（`git diff --name-only d7f5e09..d2d8c79 --` 定向扫描为空）：
  pnpm-lock.yaml / pnpm-workspace.yaml / v2/package.json /
  playwright.config.ts / v2/internal/** / packages/ui/src/** /
  packages/ai/src/types.ts / apps/docs/.vitepress/**。
- allowed_paths：除 gate-logs 外全部命中任务卡清单；gate-logs 7 个日志均为
  `R01-*` 本任务证据，符合 AGENTS §7 归档例外（未改/删他人证据）。
- 两包 package.json version 未动、无 changeset version/publish/推送痕迹。
- TDD 红证据在案：`R01-e2e-red.log`（3 failed / 1 passed，失败原因与交付
  缺口对应）；attempt1→attempt2 修正仅测试侧 href 形态兼容，合理。

## 十、结论

R01 交付满足任务卡全部验收（migration-guide / changesets-ready /
documentation）：14 行映射与 43 导出核对属实、BC 清单 62 项抽样 22 条全部
与代码一致、changeset 配置与摘要质量良好、e2e 断言真实有效、复跑抽检全绿、
范围与冻结纪律干净。BC-34 过时等 4 组事项为 Lead 已知裁决/订正项，材料
核实无误；新立 minor 2 项（Dialog close reason 枚举不全、changeset status
命令标注），建议随 Lead 订正批次一并处理，不阻塞合并。

**ACCEPTED_WITH_MINOR**