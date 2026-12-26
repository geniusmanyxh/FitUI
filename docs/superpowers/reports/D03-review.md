# D03 独立评审报告 — 基础组件文档总览 / 搜索限定 / API 检查

- 评审对象：分支 `fit2/d03-docs-core`（worktree `.worktrees/d03`），base `8e66a7d` → tip `193519c`（8 提交）
- 评审方式：两轮（第一轮需求符合性对照任务卡逐项；第二轮工程质量），全部基于实际
  `git diff 8e66a7d..HEAD` 逐文件审阅 + 定向复跑，不只信交付报告
- 评审人：D03 独立评审代理（全新实例，与开发代理无关）
- **最终判决：ACCEPTED**（major 0 / minor 4，均不阻塞合并）

## 一、第一轮：需求符合性逐项核对

| #   | 任务卡交付项                                                               | 结论 | 核对依据（实际 diff / 复跑）                                                                                                                                                                                                                                                                                                                                      |
| --- | -------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 总览页消费生成清单，禁手写重复清单                                         | PASS | `components/index.md` 直接 `import manifest.json`，按 5 类别 `v-for` 渲染；子组件锚点由 `import.meta.glob('./*.md', ?raw)` 读组件 md 原文标题按 VitePress slugify 规则计算，全文零手写组件清单                                                                                                                                                                    |
| 2   | 子组件锚点                                                                 | PASS | 锚点来自 `component.exports` 过滤 `Fit*` 非主组件 + md 标题匹配；e2e 断言全部锚点链接目标 `id` 在页面 HTML 真实存在，并真实点击首个锚点验证跳转（复跑通过）                                                                                                                                                                                                       |
| 3   | AI 组件不得出现在基础总览（隔离）                                          | PASS | manifest 仅含 ui 包 33 组件；e2e 断言总览正文无 `FitAi`、基础侧栏无 `/ai/` 链接、AI 侧栏无 FitConfigProvider 且链接全 `/ai/`（源码 + 复跑双核对）                                                                                                                                                                                                                 |
| 4   | 搜索限定（miniSearch \_searchOptions 或等效官方能力）                      | PASS | D01 已实现 `.vitepress/config.ts` L159-169 `miniSearch.searchOptions.filter`（miniSearch 官方 searchOptions 能力，按 `window.location.pathname` 前缀过滤结果 id），D03 未改该配置、交付 e2e 实证。复跑：基础页搜「安装」结果全 `/components/`、AI 独有词「单独」无结果；AI 页搜「单独」结果全 `/ai/`。AI 侧无需接口预留（AI 分区页已在基线，见 minor-1 措辞更正） |
| 5   | check-api.mjs：Props/Events/Slots/Exposes 名称集合 + 必填/默认值对照       | PASS | `parseMdApi`（表格/子节/散文归属）+ `parsePropsInterface`（可选性/JSDoc 默认）+ `parseSfc`（解构默认/defineModel/defineEmits/defineExpose/插槽）+ `compareComponent` 三维对照；复跑输出与报告一致                                                                                                                                                                 |
| 6   | UTF-8 显式编码                                                             | PASS | 两脚本所有 `readFileSync` 均显式 `'utf-8'`；e2e spawnSync `encoding: 'utf-8'`                                                                                                                                                                                                                                                                                     |
| 7   | 差异非零退出                                                               | PASS | 复跑 `node scripts/check-api.mjs` → exit 1，仅 1 条差异：`[default] FitEmpty.imageSize: 文档=96 实现=—`（33 组件缺页 0），与报告 §3 完全一致                                                                                                                                                                                                                      |
| 8   | 接入 check:api script；不接入 docs:build 门禁                              | PASS | `apps/docs/package.json` 仅新增 `check:api`/`check:coverage` 两 script，`build` 仍为 `vitepress build` 未挂门禁                                                                                                                                                                                                                                                   |
| 9   | 覆盖率检查消费生成 nav                                                     | PASS | `check-coverage.mjs` 读迁移清单 35 目录 + 生成 `docs-nav.json`，covered 须 md 存在**且**进 nav；复跑 `--pending=select,code-block` → exit 0（33/2/0）；无参数严格模式 → exit 1（missing 2），pending 白名单语义正确                                                                                                                                               |
| 10  | e2e d03.spec：总览/搜索/隔离，3 浏览器 × 4 视口，禁改 playwright.config.ts | PASS | 4 用例落 `tests/e2e/docs/d03.spec.ts`，命中全部 12 个 e2e 项目（168 = (4+10)×12 日志佐证）；`playwright.config.ts` 与 `internal/testing/src/playwright/config.ts` 均零改动；复用 D01 既有「spec 内 build+preview + route 假 Playground」模式                                                                                                                      |
| 11  | 报告：覆盖率 35 行清单 / API 差异清单 / 搜索证据 / 两轮自检                | PASS | D03-report.md §2 逐行 35 目录、§3 差异清单（1 实现侧 + 1 撤销误报 + 2 文档侧已修）、§4 搜索证据、§6 两轮自检，复核属实（见第四节）                                                                                                                                                                                                                                |
| 12  | allowed_paths / 禁改组件源码与生成器                                       | PASS | diff --stat 全部 14 文件均在任务卡 allowed_paths 内；锁文件/根配置/internal//组件源码零改动（与 Lead 抽查一致）                                                                                                                                                                                                                                                   |

FitConfigProvider 新页对照计划 9.6 模板：中文介绍、安装导入、基础用法、交互演示
（暗色/局部覆盖）、明暗切换、DemoPanel 实时调试、DemoFrame（源码/复制/独立打开）、
Props/Events(无)/Slots/Exposes/CSS Variables 表、无障碍、Vapor 说明、源码链接——全项齐备。
fb7a0bf 两处 minor 修正核实属实：`button-group.vue:12` `props.disabled ?? false` ↔ 文档补
`false`；icon.md 模块级函数表移入无 Fit 名的 `###` 子节，消除 Exposes 归属歧义。

## 二、两处敏感改动专项判决

### 2.1 提交 1b23428（D01 壳 beforeAll 钩子预算 30s→240s）— 接受，非变相放宽

- diff 实证：该提交对 `docs.spec.ts` **仅 +3 行**（2 行注释 + 1 行 `test.setTimeout(240_000)`），
  零删除；全部断言、测试逻辑、「端口被占用即失败」防残留守卫原样保留。
- 判决依据：放宽的仅是 beforeAll 内 build+preview 的**基建钩子预算**，用例级超时不变、
  仍有 240s 上限（非无限等待），不掩盖任何产品断言失败。高负载根因有旁证：
  `gate-logs/d03-e2e-attempt1.log` 实录 6 处「5335 已被占用」守卫失败与 2 例 firefox
  瞬时连接拒绝 flaky，与报告描述的并行 worktree 抢占一致。
- 副作用验证：默认端口 5335 下复跑 D01 壳 spec chromium-desktop-1440 → **10/10 通过
  exit 0**，钩子预算改动无副作用。
- 留痕缺口：30s 钩子超时的**直接日志**未入库（属开发期现象，报告自述），见 minor-2。

### 2.2 提交 e996560（预览端口 env 覆盖 + D03 预览迁 5356）— 接受，不破坏 D01 默认行为

- `const DOCS_PORT = Number(process.env.FIT_DOCS_PREVIEW_PORT ?? 5335)`：默认值 5335
  不变，仅新增 env 覆盖；零断言改动。默认行为已实测（上项 10/10）。
- 端口合规：5357 经 `netsh interface ipv4 show excludedportrange protocol=tcp` 实证确在
  Windows 保留范围（5357-5357），任务卡端口不可用属实；5358 为 AGENTS.md 分配给 D04
  的预览端口，避让正确；**5356 未出现在 AGENTS.md 任何端口表**，无冲突。
- d03.spec 该提交仅改端口常量 5358→5356 与注释，无其他改动。

## 三、第二轮：工程质量

- **解析器质量（check-api.mjs，559 行）**：stripComments 尊重字符串字面量；
  extractBalanced/splitTopLevel 处理嵌套括号与引号；多行 emits 调用签名修复
  （`/\(\s*e:\s*'([^']+)'/g`）正确且有专项单测；JSDoc「默认 X」识别排除类型词
  （boolean 等）与名词（默认插槽）；`default: undefined` 归为继承语义 prose 跳过
  严格对照，避免误报；props.X ?? 字面量兜底覆盖分组组件。设计合理、注释充分。
- **单测质量（41 = check-api 36 + check-coverage 5）**：覆盖任务卡要求的关键分支——
  多行 emits 签名、组件列表格、标题内嵌组件名、散文归属（仅/无/同名事件）、
  必填标记误判防护（必填星号/显式必填）、默认值不一致/缺失/多出、defineModel、
  动态插槽、脚本侧 slots.x、spanMethod 多行参数对象回归。断言均为具体值
  toEqual/toMatchObject，无凑数断言。复跑 41/41 通过。
- **覆盖率脚本**：pending 白名单显式、严格模式默认失败、covered 双条件（md+nav），
  5 用例含「有 md 无 nav → missing」关键分支。
- **e2e 质量**：期望清单消费 manifest（与总览页同源但独立断言，能抓总览漏渲染）；
  锚点断言到 HTML id 级 + 真实点击；搜索断言到 href 前缀级；Windows taskkill /T
  清理进程树、端口守卫防静默跑旧产物，工程细节到位。
- **静态**：format:check 664 文件通过（含新增 md 表格）；lint/typecheck 开发日志佐证。

### 问题清单

**Major：0 条。**

**Minor：4 条（均不阻塞，供 Lead 与后续任务参考）**

| #   | 级别  | 问题                                                                                                                                                                                                       | 建议                                                         |
| --- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| 1   | minor | 报告 §1/§4 称「D04 页面已在 integration 基线中」不准确：AI 总览/安装页实际来自 D01 提交 3ebdb79（基线 git log 实证），D04 组件页未合并。AI 搜索限定验证本身有效（在 D01 AI 页上实证），仅措辞失实          | Lead 知悉即可；D04 合并后其页面自动纳入同一 filter，无需改动 |
| 2   | minor | 1b23428 的「30s 钩子超时」直接日志未入库（gate-logs 仅有 attempt1 撞端口/连接拒绝证据），高负载误报根因链部分依赖报告自述                                                                                  | 改动本身已验证无害；后续基建类放宽建议保留原始失败日志       |
| 3   | minor | 解析器健壮性观察：compareComponent 未消费 impl.dynamicSlots（文档若以不含 `[` 的具体名书写动态插槽会误报「文档多出」）；parseSfc 插槽扫描用未剥注释的原文（注释内 `<slot` 会计入）。当前代码库均无实际影响 | 后续组件出现对应写法时再补分支与单测，不必现在改             |
| 4   | minor | Props 表缺列（无默认值列的 3 列表）无直接单测：现行为取末列（类型列）作默认列、落 prose 跳过对照，无误报但该分支未被显式锁定                                                                               | 建议补 1 例缺列用例固化行为                                  |

实现侧差异（非本任务问题，复核确认）：`FitEmpty.imageSize` 文档默认 96 与运行行为一致
（`empty/style/index.css` `--_fit-empty-image-size: 96px` 兜底），`empty/types.ts:8` JSDoc
未标默认——报告 §3.1 属实，维持「交 Lead 协调 empty 归属任务补 JSDoc」处置。

## 四、抽查复跑证据（评审代理实际执行）

环境：Windows / Git Bash，LANG=LC_ALL=en_US.UTF-8；浏览器测试沙箱外、显式
`FIT_TEST_PORT=5337 FIT_GALLERY_TEST_PORT=5347`，跑前 netstat 确认 5337/5347/5356/5335
均空闲，同 worktree 串行，跑后复查无残留 LISTEN。

| 命令（cwd）                                                                                                                                                                   | 结果                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `pnpm exec vitest run tests/unit/docs-api-check`（v2）                                                                                                                        | **2 文件 41/41 passed，exit 0**（15.01s；check-api 36 + check-coverage 5）                                  |
| `node scripts/check-api.mjs`（v2/apps/docs）                                                                                                                                  | **exit 1**，输出 `[default] FitEmpty.imageSize: 文档=96 实现=—`，合计 33 组件缺页 0 差异 1 条（与报告一致） |
| `node scripts/check-coverage.mjs --pending=select,code-block`                                                                                                                 | **exit 0**，covered 33 / pending 2 / missing 0，35 目录逐行与报告 §2 一致                                   |
| `node scripts/check-coverage.mjs`（严格模式）                                                                                                                                 | **exit 1**，missing 2（select/code-block），白名单语义正确                                                  |
| `pnpm format:check`（v2）                                                                                                                                                     | **664 文件全部通过**                                                                                        |
| `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 ../../tests/e2e/docs/d03.spec.ts`（v2，沙箱外） | **4/4 passed，exit 0**（47.0s）                                                                             |
| 同上改跑 `docs.spec.ts`（默认 5335，不设 FIT_DOCS_PREVIEW_PORT）                                                                                                              | **10/10 passed，exit 0**（55.2s），D01 默认行为与钩子预算改动无副作用                                       |
| `netsh interface ipv4 show excludedportrange protocol=tcp`                                                                                                                    | 5357-5357 在保留范围，任务卡预览端口不可用属实                                                              |

开发自报证据核验（磁盘实录）：`Temp/d03-unit.log` 尾部 56 文件 811/811 passed exit 0；
`v2/gate-logs/d03-e2e.log` 尾部 168 passed exit 0（零 flaky）；
`v2/gate-logs/d03-e2e-attempt1.log` 尾部 136 passed / 2 flaky / 27 did not run exit 1，
含 6 处 5335 占用守卫失败——均与报告 §5/§6 陈述一致。

评审过程备注：沙箱内首次 vitest 定向运行 worker 挂起（沙箱进程能力限制），已终止并
沙箱外重试成功；`pnpm test:unit -- <过滤>` 形式在本机疑似未生效过滤（长时间运行），
改用 `pnpm exec vitest run <过滤>` 15s 完成——不影响交付物本身结论。

## 五、最终判决

**ACCEPTED**。任务卡 6 项交付全部达标且经独立复跑证实；两处敏感基建改动均判定为
合理基建修复而非变相放宽/破坏默认行为；0 major / 4 minor（措辞更正 1、证据留痕 1、
解析器健壮性观察 2），不阻塞合并。遗留事项交 Lead：

1. FitEmpty.imageSize JSDoc 默认值标注（实现侧，协调 empty 归属任务）。
2. C11 合并后跑无参数 `check:coverage` 验收 100%（脚本已就绪）。
3. minor-1 报告措辞知悉；minor-3/4 可留待后续任务顺手补充。
