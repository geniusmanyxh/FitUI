# R01 报告 — 迁移指南、发布说明与 Changesets

## 一、任务信息

- 任务编号：R01（阶段 6 · 发布工程师）
- 任务名称：迁移指南、发布说明与 Changesets
- 开发分支：`fit2/r01-release`（worktree `.worktrees/r01`）
- 基准 SHA：`d7f5e09`（fit2/integration 阶段 6 启动提交，门禁全绿基线）
- 最终提交 SHA：见 §八 提交记录
- 任务卡：`docs/superpowers/tasks/R01.md`
- 验收：migration-guide / changesets-ready / documentation

## 二、交付物

| 交付项                                   | 位置                                                        |
| ---------------------------------------- | ----------------------------------------------------------- |
| 迁移指南完善（D01 初版框架上扩展）       | `v2/apps/docs/guide/migration.md`                           |
| 更新日志（版本策略 + 2.0 摘要，占位移除）| `v2/apps/docs/changelog/index.md`                           |
| 全部 BREAKING CHANGE 清单（BC-01 ~ 62）  | `docs/superpowers/reports/R01-breaking-changes.md`           |
| Changesets 配置（两公开包独立版本线）    | `v2/.changeset/config.json` + `pre.json`（alpha 预发布模式）|
| 本次 2.0 变更 changeset × 2              | `v2/.changeset/fit-ui-2-0-vapor.md` / `fit-ai-independent-line.md` |
| e2e（4 用例 × 12 项目 = 48）             | `v2/tests/e2e/docs/r01.spec.ts`                             |
| 门禁证据                                 | `v2/gate-logs/R01-*.log`（git add -f 归档）                 |
| 本报告                                   | `docs/superpowers/reports/R01-report.md`                    |

未改动：组件源码 / 生成器 / 锁文件 / 两包 `package.json` / playwright 配置 /
根 vitest 配置；未执行 `changeset version`、未 npm publish、未推送。

## 三、43 个原公开导出覆盖核对

基线 `specs/migration-inventory.md`（43 导出）与 Q01 权威矩阵
（`reports/Q01-migration-matrix.md`，332 条旧用例全闭环）逐项核对，结论：
**43 个导出全部保留能力并改名迁移，无静默移除**。

- 常规改名 41 个（`F*` → `Fit*`）：FButton/FButtonGroup/FIcon/FTag/FBadge/
  FAvatar/FDivider/FProgress/FInput/FInputNumber/FTextarea/FSelect/FCheckbox/
  FCheckboxGroup/FRadio/FRadioGroup/FSwitch/FForm/FFormItem/FTable/FCard/
  FPagination/FEmpty/FSkeleton/FSkeletonItem/FCodeBlock/FMenu/FTabs/FTabPane/
  FBreadcrumb/FBreadcrumbItem/FDropdown/FDropdownMenu/FDropdownItem/FAlert/
  FMessage/FNotification/FLoading/FDrawer/FPopover/FResult。
  其中 API 级重构另注：FIcon（数据化）、FMessage/FNotification（宿主化）、
  FLoading（新增 vLoading 函数指令）。
- 特例改名 2 个：`FModal` → `FitDialog`、`FToolTip` → `FitTooltip`。

落盘位置：迁移指南「公开导出覆盖核对表（43 项）」（`#r01-export-coverage`
锚点，43 行数据表，链接 Q01 矩阵 §一/§二 用例级判决）。
机器验证：`r01.spec.ts` 断言覆盖表 `tbody tr` 恰 **43 行**（12 项目全绿，见 §六）。
计划 16.3 的 14 行映射表在迁移指南「组件与 API 映射」逐项展开为代码对照
（含 FButton→FitButton、FModal→FitDialog、FToolTip→FitTooltip、type→color、
plain/text→variant、size 词表、.f-*→.fit-*、--f-*→--fit-*、Vapor 应用、
CJS→ESM、手动全局样式→自动关联）。

## 四、BREAKING CHANGE 汇总统计

`reports/R01-breaking-changes.md`：**编号 BC-01 ~ BC-62，BC-34 经 Lead 裁决
订正撤销后有效 61 项** = 环境与分发 7（BC-01~07）+ 全局 API 约定 4（BC-08~11）+
组件级 50（BC-12~62，BC-34 撤销）。编号保留不重排。
每项含影响组件、旧用法→新用法代码对照、来源报告引用。

与 Q01 矩阵交叉审计差异清单（报告 §五，共 13 条，交 Lead 裁决）要点：

- **2 条实质判决不一致**（矩阵标「等价」、任务报告披露行为差异，清单按报告收录）：
  C02 progress `textInside` 受 `showText` 约束（BC-23）、C03 skeleton
  custom/image 语义与 SkeletonItem 变体尺寸（BC-25）。建议矩阵改判「破坏替代」。
- **1 条已裁决订正**：C05 textarea 原生 `maxlength`/`minlength` 已由 ea495b5
  恢复绑定（三处一致），BC-34 订正撤销不计入（总数 62→61，编号保留）。
- 其余为「任务报告披露、矩阵用例未覆盖」的补录（C02/C04/C06/C07/C09/C10/C11
  移除类与行为收紧项），无方向性矛盾；C09-review MAJOR-1 已修复不构成变更、
  Q01 §四 O-1/O-2/O-3 为实现/环境观察项，均不收录（理由见清单 §五.12/13）。

## 五、Changesets 就绪与版本线对齐立案

### 5.1 配置与 changeset

- `config.json`：`baseBranch: fit2/integration`；`ignore` 全部 13 个 private
  包/应用/夹具（`@fit-internal/*`、`@fit-apps/*`、`@fit-fixtures/*`）；
  `privatePackages: { version: false, tag: false }`；`changelog: false`
  （发布说明由文档站 changelog 页人工维护）、`commit: false`。
- `pre.json`：`{ "mode": "pre", "tag": "alpha" }`（计划 16.2 预发布线）。
- `fit-ui-2-0-vapor.md`：`@geniusmanyxh/fit-ui: major`，正文含 BREAKING CHANGE
  摘要与迁移指南链接；`fit-ai-independent-line.md`：`@geniusmanyxh/fit-ai: major`，
  独立版本线首发说明。
- `pnpm exec changeset status --verbose`（cwd `v2/`，@changesets/cli 3.2.0
  Lead 预装；§5.2 裁决执行后复跑实录）：

```text
🦋 changeset v3.2.0
Packages to be bumped:
- major
  - @geniusmanyxh/fit-ai -> 1.0.0-alpha.1
    - .changeset/fit-ai-independent-line.md
  - @geniusmanyxh/fit-ui -> 2.0.0-alpha.1
    - .changeset/fit-ui-2-0-vapor.md
exit=0
```

  （peer 订正为 `workspace:^` 后复跑实录，无警告；早期字面量范围方案的
  提示行见 §5.2 订正说明。）

证据：`v2/gate-logs/R01-changeset-status.log`。**未执行 version/publish**
（候选版本由 Lead I06 执行；禁 npm 发布）。

### 5.2 fit-ai 版本线差异立案（已裁决执行：方案 1+2+3，Lead 提交 93490d1）

> **裁决结果**：采纳方案 1（version → 1.0.0-alpha.0）+ 方案 2（changeset 不动，
> status 复跑 fit-ai → 1.0.0-alpha.1 已验证）+ 方案 3（可选 peer +
> peerDependenciesMeta.optional）。**peer 声明执行时订正为
> `workspace:^`**：立案的字面量 `^2.0.0-alpha.1` 在 workspace 安装时因
> 当前 fit-ui 骨架版 2.0.0-alpha.0 不在范围内，pnpm（autoInstallPeers）
> 转 registry 解析失败（ERR_PNPM_NO_MATCHING_VERSION，I06 根安装实证）；
> 字面量 `^2.0.0-alpha.0` 同样触发 registry 解析失败。`workspace:^`
> 强制 workspace 链接，安装恒可行；pnpm pack/publish 时自动替换为
> `^<当前 fit-ui 版本>`（候选版产出后即 `^2.0.0-alpha.1`），语义与立案
> 一致且随版本线自动联动。treeshake 回归见 Lead 裁决执行门禁日志；
> changelog info 框已改「已裁决执行」。以下原文保留作立案记录。

现状：两包 `package.json` 骨架版本均为 `2.0.0-alpha.0`；计划 16.2 要求
fit-ai 走独立 **1.0.0** 线（1.0.0-alpha.1 → … → 1.0.0）。pre 模式下 major
bump 使 status 输出 `fit-ai -> 2.0.0-alpha.1`，与计划不符（changelog 页已
info 框披露）。对齐方案（改动清单，Lead 裁决后执行）：

1. `v2/packages/ai/package.json` L3：`"version": "2.0.0-alpha.0"` →
   `"1.0.0-alpha.0"`。pre(alpha) 模式下 major bump 将产出 `1.0.0-alpha.1`
   （与 fit-ui `2.0.0-alpha.0` → `2.0.0-alpha.1` 的已验证行为同构）。
2. `.changeset/fit-ai-independent-line.md` 无需改动（major 声明与版本线无关）；
   改后重跑 `changeset status` 预期 `fit-ai -> 1.0.0-alpha.1`。
3. 可选子项（同案裁决）：计划 16.2「AI 显式声明兼容的 Core 版本范围」目前
   未落（fit-ai peerDependencies 仅 `vue`）。因 AI 包零 Core 运行时依赖
   （treeshake ai-isolation 实证），建议以**可选 peer** 表达：
   `peerDependencies["@geniusmanyxh/fit-ui"] = "^2.0.0-alpha.1"` +
   `peerDependenciesMeta` optional。注意：此改动影响 tarball 依赖断言，
   需 Q03/I06 回归 `tests/treeshake`「AI 依赖锁定具体版本」场景后合入。
4. 若 Lead 决定暂维持 2.0.0 线：须在 I06 候选版本前统一口径并更新 changelog
   披露框，避免发布说明与实际版本矛盾。

### 5.3 icons 公开数据集决策建议（ADR-004 §6 遗留）

**1.x 消费方式实测**（主工作区只读对照）：

- `packages/fit-ui/src/FIcon/index.vue`：`<i :class="iconClasses">`，
  `allIconObj[props.icon]` 将字符串名映射为 UnoCSS 工具类。
- `packages/fit-ui/utils/ficon/`：三个集合共 **193 个图标名** ——
  mono 179（`i-mi-*`，Mono Icons）、logo 8（`i-bxl-*`，BoxIcons Logos，
  文件标注 `@deprecated`）、google 6（`i-ic-*`，Google Material Icons，
  标注 `@deprecated`）；`allIconSafelist` 供 UnoCSS preset-icons safelist。
- 结论：1.x **自身不携带 SVG 数据**，图标渲染依赖消费侧 UnoCSS
  preset-icons 管线 + safelist（或预编译 CSS）；数据集本质是「名→类名」映射。

**2.0 现状**：`FitIconData = { viewBox, body }` 内联 SVG；
`@fit-internal/icons` 22 个内部图标模块（private 不发布）；ui exports 无
`./icons` 子路径；`registerIcons` 显式注册表（treeshake 场景 5 实证单图标
按需、未用图标零残留）。

**建议：2.0.0 维持自备 FitIconData，不发布公开数据集**；是否发布留待 2.0
后 minor 版本决策。利弊：

- 维持自备（建议）：
  - 利：不新增公开 API 面与版本线承诺（16.2 只定义两公开包）；天然按需
    摇树；规避第三方图标集（Mono/BoxIcons/Material 许可各异）的再分发
    许可与署名维护；不阻塞 2.0 候选；与 ADR-004 §6 阶段 3–5 契约一致。
  - 弊：1.x 的 193 个图标名无法一键映射，迁移者需自备 SVG 数据；无官方
    数据集，DX 弱于同类库的独立 icons 包。
- 发布公开数据集（备选，独立公开包 `@geniusmanyxh/fit-icons` 或 ui
  `./icons` 子路径）：
  - 利：迁移平滑、官方维护、生态完整。
  - 弊：新增第三公开包/版本线或新 exports 契约；需图标数据许可审查与
    署名清单；需定义逐图标子路径按需契约与体积门禁；长期维护成本高。

迁移指南「图标消费方式」已按「自备 + 两种消费方式（`:icon` 对象 /
`registerIcons`）」如实落盘，并标注公开数据集决策留待 minor（本节立案）。
Lead 裁决后由 Lead 落盘 ADR-004 补记；若裁决改为发布，迁移指南该节随
I06 后续 minor 任务更新。

> **裁决结果（已执行）**：采纳建议——2.0.0 维持自备 FitIconData，不发布
> 公开数据集；是否发布留 post-2.0 minor 决策。ADR-004 §6 补记已落盘。

## 六、测试证据（实际执行，cwd `v2/`，LANG/LC_ALL=en_US.UTF-8）

浏览器测试沙箱外、同 worktree 串行、运行前确认端口无 LISTENING；
显式 `FIT_TEST_PORT=5368 FIT_GALLERY_TEST_PORT=5378`（R01 分配端口）；
docs preview 端口 **5379** 为 R01 自选（任务卡未分配 docs preview 端口，
已避开 AGENTS.md 全部已分配端口），由 r01.spec 自起自清（Windows
`taskkill /T` 连子进程结束）。复用既有 webServer 与 global-setup，
未改 playwright 配置。

### 6.1 TDD 红证据

```bash
FIT_TEST_PORT=5368 FIT_GALLERY_TEST_PORT=5378 \
  pnpm --filter @fit-internal/testing exec playwright test \
  --config=../../playwright.config.ts ../../tests/e2e/docs/r01.spec.ts \
  --project=chromium-desktop-1440
```

结果：**3 failed / 1 passed**（迁移页章节缺失、changelog 占位声明未移除、
导航入口缺失均按预期失败；分类隔离回归既有行为通过）。
证据：`v2/gate-logs/R01-e2e-red.log`。

### 6.2 静态门禁（第一轮，实现完成后）

| 命令                        | 结果                                        |
| --------------------------- | ------------------------------------------- |
| `pnpm lint`                 | 0 warnings / 0 errors（646 文件）           |
| `pnpm format:check`         | 全部通过（798 文件）                        |
| `pnpm typecheck`            | exit=0                                      |
| `pnpm test:unit`            | **992 passed**（70 文件）                   |
| `pnpm test:package`         | **48 passed**（5 文件）                     |
| `pnpm test:treeshake`       | **11 passed**（含 ai-isolation A/B）        |
| `pnpm docs:build`           | build complete（12.05s）                    |
| `pnpm exec changeset status`| exit=0（输出见 §5.1）                       |
| `git diff --check`          | exit=0                                      |

证据：`v2/gate-logs/R01-static-gates.log`、`R01-changeset-status.log`、
`R01-docs-build.log`。注：static-gates 日志内首次 `pnpm test` exit=1 系
误用不存在的脚本名（正确脚本 `test:unit`，同日志内补跑全绿）；首次
`changeset status` exit=1 系误在仓库根执行（`.changeset` 在 `v2/` 下），
正确 cwd 复跑证据为 `R01-changeset-status.log`。

### 6.3 e2e 绿跑（docs 全域 372 = 31 用例 × 12 项目）

```bash
FIT_TEST_PORT=5368 FIT_GALLERY_TEST_PORT=5378 \
  pnpm --filter @fit-internal/testing exec playwright test \
  --config=../../playwright.config.ts ../../tests/e2e/docs
```

- **attempt1**（`R01-e2e-green-attempt1.log`）：r01 迁移页用例在全部 12
  项目失败。根因：侧边栏 href 断言只接受 clean URL `/guide/migration`，
  而 SSR 产物恒为 `/guide/migration.html`（dist 实测；docs 未启用
  cleanUrls，水合前后均带 `.html`）。修复：断言改为
  `/^\/guide\/migration(\.html)?$/` 兼容两种形态（仅测试侧修正，非产品缺陷）。
- **attempt2**（`R01-e2e-green.log`）：**372 passed (27.4m)**，exit=0，
  全绿（31 用例 × 12 项目，含 r01.spec 48 用例）。

r01.spec 4 用例覆盖：迁移页可达 + 侧边栏入口 + 8 个必备章节 + 16.3 关键
映射行 + 覆盖表 43 行；changelog 可达 + 导航入口 + 占位移除 + 基础/AI 两节 +
迁移指南链接 + 破坏性变更披露；代码块复制（chromium 读真实剪贴板，其余
浏览器 writeText 记录桩，copied 态 2s 复位）；基础/AI 分类隔离回归。

### 6.4 第二轮自检（spec 修正与新文件落盘后复跑）

- `pnpm exec oxfmt --check <r01.spec.ts 绝对路径>`：exit=0（attempt1 修正后
  格式已合规，无需重写，绿跑 attempt2 即最终文件）。
- `pnpm lint`：0 warnings / 0 errors（647 文件）；`pnpm format:check`：
  全部通过（803 文件）；`pnpm typecheck`：exit=0；`git diff --check`：exit=0。
  证据：`v2/gate-logs/R01-round2-static.log`。
- unit / package / treeshake 未重复跑：第一轮后产品源码与单测零改动
  （仅 docs md、e2e spec、changeset 文件、报告），第一轮 992 / 48 / 11
  全绿结果持续有效；e2e 以 attempt2 全量 docs 域复跑为第二轮浏览器证据。

### 6.5 范围披露

- R01 仅改 docs 内容与新增 docs e2e，浏览器绿跑取 **docs 全域 372**
  （D05 先例：docs 任务跑 docs 全矩阵 324）；全量 e2e（阶段 6 基线 576 +
  本次新增 48 = 624）与 a11y 55 由 Lead I06 全量复跑（Q04 无障碍专项并行）。
- 覆盖率：R01 无产品源码改动，单测覆盖率沿用阶段 6 基线（unit 992 全绿）。
- 明暗模式：docs 站点明暗联动由既有 docs.spec/d05.spec 用例回归覆盖（绿跑
  包含），R01 未新增主题行为。

## 七、风险及依赖

1. **Vue 3.6 预发布**：仅交付本地候选版本，`vue: ^3.6.0-rc.20` 门槛已在
   迁移指南/更新日志 warning 框披露；正式公开发布由项目负责人决定。
2. **fit-ai 版本线不一致**：已裁决执行（§5.2 方案 1+2+3，Lead 提交 93490d1）。
3. **icons 公开数据集**：已裁决——2.0.0 维持自备 FitIconData 不发布公开数据集，
   是否发布留 post-2.0 minor；ADR-004 §6 补记已由 Lead 落盘。
4. **BC 差异清单 13 条**（`R01-breaking-changes.md` §五）：已裁决执行——
   2 条矩阵判决改判「破坏替代」（矩阵 §二.7#6 / §二.10#3，表下附注披露）+
   textarea BC-34 订正撤销（ea495b5，总数 62→61）+ 其余补录确认接受。
5. 本任务破坏性变更：无（纯文档/版本管理设施；所汇总的 62 项 BC 为 2.0
   各任务已合并变更的清单化，非 R01 新引入）。
6. 依赖：Q01 矩阵（已合并）、全部组件任务报告（已合并）、@changesets/cli
   3.2.0（Lead 预装）。无未完成实现项。

## 八、提交记录

- 提交1：`51f78fc` —
  `docs(r01): 迁移指南完善、更新日志、62项BC清单与Changesets就绪（docs域e2e 372全绿）`
  （15 文件：migration.md / changelog / r01.spec.ts / .changeset×4 /
  R01-breaking-changes.md / gate-logs×7）。
- 提交2：本报告归档（仅 `docs/superpowers/reports/R01-report.md`，
  SHA 见 git log，紧随提交1）。

## 九、交付状态

**READY_FOR_REVIEW**