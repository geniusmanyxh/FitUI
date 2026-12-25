# D03 报告 — 基础组件文档总览、搜索及 API 文档检查

- 分支：`fit2/d03-docs-core`（worktree `.worktrees/d03`，base `8e66a7d`）
- 任务卡：`docs/superpowers/tasks/D03.md`
- 状态：READY_FOR_REVIEW

## 一、交付物清单

| 交付项          | 位置                                                                       | 说明                                                                                                                                                       |
| --------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 总览页          | `v2/apps/docs/components/index.md`                                         | 消费 `packages/ui/src/generated/manifest.json`，按 5 类别分组；子组件锚点由 `import.meta.glob` 读组件 md 原文标题按 VitePress slugify 规则计算，零手写清单 |
| API 检查脚本    | `v2/apps/docs/scripts/check-api.mjs`（+ `check-api.d.mts`）                | 解析 md 的 Props/Events/Slots/Exposes 表，与 `types.ts` + SFC 实现对照（名称集合 / 必填 / 默认值）；差异非零退出；全部文件读写显式 `utf-8`                 |
| 覆盖率检查脚本  | `v2/apps/docs/scripts/check-coverage.mjs`（+ `check-coverage.d.mts`）      | 断言 34 目录 + config-provider 均有 md 且进生成侧边栏（docs-nav.json），缺失即失败；支持 `--pending=<dir,...>` 白名单                                      |
| package scripts | `v2/apps/docs/package.json`                                                | 新增 `check:api`、`check:coverage`；**未接入 `docs:build` 门禁**（Lead 验收期手动跑）                                                                      |
| 单测            | `v2/tests/unit/docs-api-check/check-api.test.ts`、`check-coverage.test.ts` | 共 41 用例，覆盖解析器关键分支（表格 / 散文归属 / 默认值归一化 / 多行 emits 签名 / SFC 解构默认值 / defineModel / 动态插槽等）                             |
| e2e             | `v2/tests/e2e/docs/d03.spec.ts`                                            | 4 用例：总览链接=manifest 且逐页可达+锚点存在+真实点击跳转、基础搜索限定、AI 搜索限定、分类隔离回归；3 浏览器 × 4 视口共 12 项目                           |
| 新文档页        | `v2/apps/docs/components/config-provider.md`                               | FitConfigProvider Props/Slots + DemoFrame/DemoPanel 演示                                                                                                   |
| 基建修复        | `v2/tests/e2e/docs/docs.spec.ts`                                           | D01 壳测试 `beforeAll` 钩子预算 30s→240s；预览端口支持 `FIT_DOCS_PREVIEW_PORT` 覆盖（默认 5335 不变）。均零断言改动，详见第五节                            |

搜索限定由 D01 已实现的 `apps/docs/.vitepress/config.ts` `miniSearch.searchOptions.filter`（L159-169，按 `window.location.pathname` 前缀过滤结果 id）承担；D03 未改该配置，交付 e2e 验证证据（见第四节）。AI 分区搜索限定同样已验证通过（AI 总览/安装页来自 D01 提交 3ebdb79，已在 integration 基线中；D04 组件页尚未合并，合并后自动纳入同一 filter）。

## 二、文档覆盖率（35 目录逐行）

命令：`pnpm --filter @fit-apps/docs run check:coverage --pending=select,code-block`（exit 0）

| #   | 目录            | 状态                  |
| --- | --------------- | --------------------- |
| 1   | icon            | covered               |
| 2   | button          | covered               |
| 3   | divider         | covered               |
| 4   | tag             | covered               |
| 5   | badge           | covered               |
| 6   | avatar          | covered               |
| 7   | progress        | covered               |
| 8   | card            | covered               |
| 9   | empty           | covered               |
| 10  | skeleton        | covered               |
| 11  | result          | covered               |
| 12  | checkbox        | covered               |
| 13  | radio           | covered               |
| 14  | switch          | covered               |
| 15  | form            | covered               |
| 16  | input           | covered               |
| 17  | input-number    | covered               |
| 18  | textarea        | covered               |
| 19  | dialog          | covered               |
| 20  | drawer          | covered               |
| 21  | loading         | covered               |
| 22  | tooltip         | covered               |
| 23  | popover         | covered               |
| 24  | dropdown        | covered               |
| 25  | alert           | covered               |
| 26  | message         | covered               |
| 27  | notification    | covered               |
| 28  | table           | covered               |
| 29  | pagination      | covered               |
| 30  | menu            | covered               |
| 31  | tabs            | covered               |
| 32  | breadcrumb      | covered               |
| 33  | select          | pending（C11 未合并） |
| 34  | code-block      | pending（C11 未合并） |
| 35  | config-provider | covered（本任务新增） |

合计：**covered 33 / pending 2 / missing 0**。

pending 说明：`select`、`code-block` 的文档页属 C11 交付，派单时 C11 尚未合入 integration 基线。脚本默认严格模式（不带 `--pending` 时 pending 目录计为 missing 并非零退出）；C11 合并后 Lead 直接跑 `check:coverage`（无参数）即可验收 100%。covered 判定同时要求 md 存在**且**组件进入生成侧边栏 docs-nav.json，非仅查文件。

## 三、API 文档与实现一致性（check:api）

命令：`pnpm --filter @fit-apps/docs run check:api` → exit 1，输出：

```
[default] FitEmpty.imageSize: 文档=96 实现=— — 默认值与实现不一致
合计：33 组件，缺页 0，差异 1 条。
```

### 3.1 实现侧缺口（只报告，交 Lead 协调，未改组件源码）

| 组件     | 项                 | 文档值 | 实现侧现状                                                                                                                                             | 建议                                                                                               |
| -------- | ------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| FitEmpty | `imageSize` 默认值 | `96`   | `packages/ui/src/empty/types.ts:8` JSDoc 仅写「插图容器宽高（px）」未标默认；实际默认由 `empty/style/index.css:7` `--_fit-empty-image-size: 96px` 兜底 | 文档值与运行行为一致；请 Lead 协调 empty 归属任务在 types.ts JSDoc 补「默认 96」标注，脚本即可归零 |

### 3.2 已撤销的误报（解析器缺陷，本任务修复）

首轮曾报 `FitTable.cell-click` 事件缺失，经核实为 `parseEmitsInterface` 正则缺陷：`FitTableEmits`（`table/types.ts:130-136`）的 `cell-click` 调用签名换行书写，旧正则不允许 `(e:` 之间出现空白。已在提交 `ca8a9bc` 修复为 `/\(\s*e:\s*'([^']+)'/g` 并补单测（40→41 用例）。**该差异不成立，已撤销。**

### 3.3 文档侧 minor 差异（已直接修复，提交 fb7a0bf）

| 文件                   | 修复                                                              |
| ---------------------- | ----------------------------------------------------------------- |
| `components/button.md` | `FitButtonGroup.disabled` 默认值补 `false`（与 SFC 解构默认一致） |
| `components/icon.md`   | 模块级函数表移入 Exposes 子节，消除解析归属歧义                   |

## 四、搜索限定与分类隔离证据

实现（D01 已有，本任务未改动）：`apps/docs/.vitepress/config.ts` L159-169，`miniSearch.searchOptions.filter` 按当前路径前缀过滤——`/components/` 页面仅保留 id 以 `/components/` 开头的结果，`/ai/` 同理，其余页面不过滤。

e2e 断言（`v2/tests/e2e/docs/d03.spec.ts`，12 项目全部通过）：

1. **总览可达**：`/components/` 正文组件链接目标页集合与 manifest 33 组件完全一致；逐页 HTTP 200 且含组件名；全部子组件锚点链接的目标 `id` 在页面 HTML 中真实存在；浏览器内真实点击首个锚点链接，断言 URL 跳转且目标标题可见。
2. **基础搜索限定**：基础页搜「安装」结果全部 `/components/` 前缀；搜 AI 独有词「单独」显示无结果。
3. **AI 搜索限定**：AI 页搜「单独」结果全部 `/ai/` 前缀。
4. **分类隔离回归**：基础侧栏含 FitConfigProvider、无 FitAi、无任何 `/ai/` 链接，总览正文无 AI 组件名；AI 侧栏无 FitConfigProvider、链接全部 `/ai/`。

## 五、偏差与基建修复说明

1. **docs 预览端口 5357 → 5356**：任务卡指定 5357，但本机该端口被 Windows http.sys（WSD 服务，PID 4）URL 保留，任何进程 bind 均返回 `EACCES`（`127.0.0.1` 亦然）。初版改用 5358 并通过定向与首轮全量验证；收尾时发现 AGENTS.md 端口表已将 **5358 分配给 D04 作预览端口**，为避免远期互撞，最终改用**未分配的 5356**（跑前复核空闲），文件头注释注明。不影响任务卡其余端口（dev 5117 / test 5337 / gallery 5347 均按卡使用）。
2. **D01 `docs.spec.ts` 钩子预算**（提交 `1b23428`，allowed_paths 内）：
   - 现象与根因：全量 e2e 第二轮中，同机兄弟 worktree（c11/q01）并行跑测试抢占 CPU/磁盘，docs build 耗时超过 Playwright **默认 30s** 的 `beforeAll` 钩子预算，钩子超时判失败；且钩子中途失败会遗留已 spawn 的 preview 进程，导致后续项目再跑时撞 5335 端口连锁失败（第一轮全量也出现过 1 例 5335 撞端口失败，同为此负载性根因）。
   - 修复：`beforeAll` 首行加 `test.setTimeout(240_000)`，钩子预算 **30s → 240s**；`d03.spec.ts` 同样设置。240s 覆盖高负载下 build+preview 的最坏耗时，仍保留超时上限（非无限等待）。
   - 改动范围核验：该提交对 `docs.spec.ts` 仅 **+3 行**（2 行注释 + 1 行 `test.setTimeout`），**未放宽/修改任何断言与测试逻辑**；`beforeAll` 内「端口被占用即失败」的防残留守卫原样保留。
3. **D01 `docs.spec.ts` 预览端口可覆盖**（收尾提交，allowed_paths 内）：
   - 现象与根因：收尾第一轮全量 e2e 中，兄弟 worktree **q01 正在并行跑自己的全量 Playwright 矩阵**（进程列表实证：q01 的 playwright cli + 三浏览器 worker + vitepress build）。D01 spec 硬编码预览端口 5335，而 AGENTS.md 端口表已将 **5335 复用为 C10 测试端口**（「5335 复用 D01 已退役预览端口」）——跨 worktree 并行时 5335 必然互撞。本侧「端口被占用即失败」守卫正确拒绝在他人预览上静默运行，表现为 firefox-tablet-768 / webkit-laptop-1280 / webkit-mobile-390 三个项目的 `beforeAll` 失败（各连带 9 例 did not run，共 27）。
   - 修复：`const DOCS_PORT = Number(process.env.FIT_DOCS_PREVIEW_PORT ?? 5335)`——默认值不变（不影响 Lead / 其他 worktree 既有行为），并行时以环境变量错峰。收尾第二轮以 `FIT_DOCS_PREVIEW_PORT=5355`（未分配端口）运行。**仅改端口取值，零断言改动**。
   - 同轮 2 例 firefox `NS_ERROR_CONNECTION_REFUSED` flaky（DemoPanel / 主题联动，retry #1 均通过）：q01 三浏览器矩阵 + 构建并行的高负载下瞬时连接拒绝，属负载性抖动，非断言/产品缺陷；第二轮结果见第六节。
4. **cell-click 误报撤销**：见 3.2，属检查脚本自身缺陷修复，非文档/组件改动。

## 六、两轮自检证据

### 第一轮（交付期）

- 定向单测：`tests/unit/docs-api-check/` 全绿（41 用例）。
- 定向 e2e：`d03.spec.ts` chromium-desktop-1440 项目 4/4 通过。
- 静态：`format:check` 通过、lint 0 错、typecheck 通过。
- `check:coverage --pending=select,code-block` exit 0（33/2/0）；`check:api` 定位差异并驱动 3.2/3.3 修复。

### 第二轮（收尾全量）

- 全量单测：`pnpm test:unit`（v2，maxWorkers=2）→ **56 文件 811/811 passed，exit 0**（Duration 785.45s；其中 docs-api-check 41 用例 = check-api 36 + check-coverage 5，全绿）。日志：`C:/Users/16245/AppData/Local/Temp/d03-unit.log`。
- 全量 docs e2e（168 例 = (d03 4 + docs 10) × 12 项目，workers=1，retries=1）：
  - 第一轮：`FIT_TEST_PORT=5337 FIT_GALLERY_TEST_PORT=5347 FIT_DOCS_PORT=5117 pnpm exec playwright test --config=../../playwright.config.ts ../../tests/e2e/docs/`（cwd `v2/internal/testing`）→ 136 passed / 2 flaky / 3 failed / 27 did not run（exit 1，14.3m）。根因：q01 并行矩阵互撞 5335 + 高负载瞬时连接拒绝（第五节第 3 条）。日志：`v2/gate-logs/d03-e2e-attempt1.log`。
  - 第二轮（端口覆盖修复后）：同命令追加 `FIT_DOCS_PREVIEW_PORT=5355`，d03 预览 5356 → **168/168 passed，exit 0（13.2m，零重试零失败零 flaky）**。日志：`v2/gate-logs/d03-e2e.log`（两份日志被 `.gitignore` 的 `*.log` 规则忽略，评审修复轮已 `git add -f` 强制归档入库，见第八节）。
- 静态复核：`format:check` 664 文件通过、lint 0 错、typecheck 通过。
- `check:coverage` / `check:api` 复跑结果同第二、三节。

## 七、提交链

```
a09fd2b feat(docs): 新增 API 一致性与文档覆盖率检查脚本及单测
fb7a0bf docs(docs): 新增 FitConfigProvider 文档页并修正 API 文档 minor 差异
5615896 docs(docs): 重写基础组件总览页消费生成清单与子组件锚点
268f767 test(docs): 新增 D03 总览链接/锚点/搜索限定/分类隔离 e2e
ca8a9bc fix(docs): check-api 修复多行 emits 调用签名误报并消除 lint 违规
1b23428 test(docs): D01 文档壳 beforeAll 放宽钩子预算避免高负载误报
e996560 test(docs): D01 壳预览端口支持环境覆盖并将 D03 预览迁至未分配端口 5356
```

最终代码 SHA：`e996560`（报告提交见最终 git log）。

约束遵守：未改组件源码 / 生成器 / `playwright.config.ts` / 锁文件 / 根配置；未手写侧边栏；`check:api` 未接入 `docs:build`；新文件均先过 oxfmt；未 push。

## 八、评审修复（4 条 minor 逐一处置）

评审报告：`docs/superpowers/reports/D03-review.md`（ACCEPTED，major 0 / minor 4）。本节改动与修复代码同提交入库（git log 最新一条）。

### minor-1 报告措辞失实（AI 页来源）— 已更正

§1 中「D04 页面已在 integration 基线中」更正为「AI 总览/安装页来自 D01 提交 `3ebdb79`，已在 integration 基线中；D04 组件页尚未合并，合并后自动纳入同一 filter」。`git show 3ebdb79` 实证该提交含 `ai/index.md`、`ai/installation.md`。AI 搜索限定的 e2e 验证本身不受影响（在 D01 AI 页上实证有效）。

### minor-2 30s 钩子超时直接日志缺失 — 已复现采集并强制归档

开发期原始失败日志未留存，本轮按评审建议补采直接证据：

- 方法：临时恢复 `1b23428` 修复前（`ca8a9bc` 版本）的 `docs.spec.ts`（默认 30s 钩子预算、预览端口 5335）；预启动 playground(5337)/gallery(5347) dev 服务供 webServer 复用（`unset CI`）；以 40 个 node 忙循环进程模拟当时兄弟 worktree 并行 build + 三浏览器矩阵的 CPU 抢占（本机 20 逻辑核；空载 docs build 约 9.5s）。
- 命令（cwd `v2`）：`FIT_TEST_PORT=5337 FIT_GALLERY_TEST_PORT=5347 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 ../../tests/e2e/docs/docs.spec.ts`。
- 结果：**`"beforeAll" hook timeout of 30000ms exceeded`**（1 failed / 9 did not run，exit 1），与第五节第 2 条根因自述一致。
- 采集后已恢复修复版 spec（`git diff` 零差异），负载进程与 dev 服务全部清理（5335/5337/5347/5356 复核空闲）。
- 日志：`v2/gate-logs/d03-hook-timeout-repro.log`（含方法说明头）。该日志与 §6 两份全量 e2e 日志（`d03-e2e-attempt1.log`、`d03-e2e.log`）均被根 `.gitignore` 的 `*.log` 规则忽略，本轮三份一并 `git add -f` 强制归档入库。

### minor-3 解析器健壮性观察 — 注释记录，零行为改动

按评审建议「不必现在改」，在 `check-api.mjs` 两处补「已知局限」注释，记录触发条件与后续补救方向：

- `parseSfc` 插槽扫描（~L400）：用原文 `source` 而非 `stripComments` 产物，模板 HTML 注释内的 `<slot` 会被计入；
- `compareComponent`（~L498）：未消费 `impl.dynamicSlots`，文档若以不含 `[` 的具体名书写动态插槽会误报「文档多出」。

当前代码库均无此写法；后续出现时再补剥离逻辑/分支与单测。

### minor-4 Props 表缺默认值列无单测 — 已补 1 例固化行为

`check-api.test.ts` 的 `compareComponent` describe 新增「Props 表缺默认值列（3 列表）：末列（类型）作默认列，落 prose 跳过默认值对照」：断言解析结果 `{ required: false, default: null, prose: true }`，且与带默认值的实现对照零差异（无误报）。docs-api-check 单测 **41 → 42**（check-api 36 → 37）。

### 修复后验证（本轮全部完成）

- 定向单测：`tests/unit/docs-api-check/` **42/42 passed**（check-api 37 + check-coverage 5）。
- 全量单测：`pnpm test:unit`（v2）→ **56 文件 812/812 passed，exit 0**（Duration 755.07s）。日志：`C:/Users/16245/AppData/Local/Temp/d03-fix-unit.log`。
- 静态：`lint` 0 警告 0 错误（530 文件）、`format:check` 664 文件全部通过、`typecheck` 无错误输出，均 exit 0。日志：同目录 `d03-fix-lint.log` / `d03-fix-format.log` / `d03-fix-typecheck.log`。
- `check:api` 复跑：仍仅 `FitEmpty.imageSize` 1 条差异（exit 1，§3 结论不变）；`check:coverage --pending=select,code-block` exit 0（33/2/0）。
- e2e 未重e2e 未重跑：本轮改动为报告措辞、注释与新增单测，零运行时/断言行为改动，§6 的 168/168 证据继续有效。

## 九、C11 合并后复核（coverage 100%）

前提：C11（FitSelect/FitCodeBlock）经 `6068412` 合入 fit2/integration，Lead 将 integration 合入本分支（合并提交 `c25f745`，零冲突）。本轮为纯验证 + 报告更新，**零脚本/文档页改动**（`select.md`/`code-block.md` 由 C11 自带，已核实存在）。

### 9.1 无参 check:coverage → 100%

命令（cwd `v2`）：`pnpm --filter @fit-apps/docs run check:coverage`（不带 `--pending`，严格模式）→ **exit 0**：

```
合计 35 目录：covered 35 / pending 0 / missing 0
```

34 个 inventory 目录全部 covered（含此前 pending 的 `select`、`code-block`）+ `config-provider` covered。covered 判定 = md 存在且进入生成侧边栏 docs-nav.json。§2 表中两条 pending 状态自本轮起消除，**文档覆盖率 100%**。日志：`v2/gate-logs/d03-c11-coverage.log`（35 行逐项 covered）。

### 9.2 check:api 复跑 → 仍仅 1 条实现侧差异

命令：`pnpm --filter @fit-apps/docs run check:api` → exit 1：

```
[default] FitEmpty.imageSize: 文档=96 实现=— — 默认值与实现不一致
合计：35 组件，缺页 0，差异 1 条。
```

组件数 33 → 35（新增 FitSelect/FitCodeBlock），**C11 组件零新差异**：select/code-block 的文档 API 表与 types.ts + SFC 实现对照全部一致。唯一差异仍为 §3.1 的 `FitEmpty.imageSize`（实现侧 JSDoc 缺「默认 96」标注，Lead 负责协调修复，本任务只记录）。日志：`v2/gate-logs/d03-c11-api.log`。

### 9.3 验证范围说明

- 本轮零代码/文档页改动，按任务约定无需重跑单测与静态检查（上一提交 `f0201ce` 的全量 56 文件 812/812、lint/format/typecheck 零错证据有效）。
- docs e2e 未重跑：未改任何影响 docs 运行时的文件，§6 的 168/168 证据继续有效。
- 两份复核日志被根 `.gitignore` 的 `*.log` 规则忽略，已 `git add -f` 强制归档，与报告同提交入库。
