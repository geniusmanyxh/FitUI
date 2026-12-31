# FitUI 2.0 下一阶段全面优化升级与多智能体协同开发方案

> **执行要求**：由 Lead 统一管理。执行智能体使用 Superpowers 的 `executing-plans` 或 `subagent-driven-development` 流程，严格按照任务卡逐项实施，执行 TDD、双轮评审和独立验收。
>
> **建议归档位置**：`docs/superpowers/plans/fitui-2.0-next-stage-upgrade-plan.md`
>
> **当前基准**：`dev-vite8` · `53fe7db` · Core `2.0.0-rc.1` · AI `1.0.0-rc.1`
>
> **交付目标**：本地正式候选 Core `2.0.0` / AI `1.0.0`，不包含远程推送、正式标签、npm 发布及线上部署。

---

# 第一章　项目目标与总体策略

## 1.1 产品定位

将 FitUI 建设成为：

**面向现代企业应用与 AI 工作台的 Vue Vapor 原生组件库。**

主要对标对象及各自的参考方向如下。

| 对标对象 | 重点参考内容 |
|---|---|
| [Element Plus](https://element-plus.org/zh-CN/component/overview.html) | Vue 开发体验、组件完整度、企业业务覆盖 |
| [Ant Design](https://ant.design/components/overview-cn/) | 设计体系、复杂组件交互、企业级产品规范 |
| [Ant Design X](https://x.ant.design/index-cn/) | AI 交互、消息生命周期、智能工作台 |
| [Naive UI](https://www.naiveui.com/) | TypeScript 开发体验、主题配置、组件组合 |

保持 FitUI 自身的深海青品牌体系、纯 Vapor 架构和双包策略。竞品用于确定能力标准，禁止直接复制其源码、品牌资产和视觉资源。

## 1.2 当前基准

以下数据来自现有 RC.1 验收记录及上一轮实际评审。

| 项目 | 当前状态 | 下一阶段目标 |
|---|---:|---|
| 基础组件组 | 41 | 至少 45 |
| AI 组件组 | 14 | 保持现有组件完整，优先增强能力 |
| 公开示例 | 174 | 至少 220 |
| 单元测试 | 2189 项 | 原有全部通过，新增行为全部覆盖 |
| 语句覆盖率 | 98.36% | 保持现有质量门槛 |
| Chromium E2E | 1492 通过 | 全量通过，保留合理的视口跳过 |
| 视觉回归 | 169 通过 | 扩展移动端、文档和真实业务页面 |
| 无障碍测试 | 518 通过、2 失败 | 0 失败 |
| 国际化 | zh-CN、en-US | 增加自定义语言字典能力 |
| 真实 AI 协议 | 本地模拟 | 模拟流与真实流式接口均可使用 |
| 性能评估 | 自身基线 | 增加同条件竞品对照 |
| SSR | 未验证 | 明确实测支持边界 |
| 版本状态 | 本地 RC.1 | 本地正式候选 |

组件数量按照 `component.meta.ts` 对应的独立组件组统计。公开子组件、辅助组件、类型导出分别统计，禁止混用统计口径。

## 1.3 已确定的开发策略

本轮采用以下五项决策。

1. **全面追赶**。覆盖视觉精修、交互优化、企业组件、AI 增强、文档、性能与兼容性。
2. **分阶段兼容扩展**。RC.2 保持公开 API 零差异，后续里程碑允许经过批准的兼容性新增。
3. **保留深海青设计体系**。通过系统精修提高完成度，保持品牌连续性。
4. **真实 AI 协议位于参考应用层**。公共 AI 组件保持受控，不绑定模型厂商。
5. **以业务场景作为最终验收标准**。必须完成四条真实业务流程，同时通过工程质量门禁。

本轮不要求逐项补齐所有竞品组件目录。未纳入本计划的组件进入后续路线图，避免开发范围持续扩大。

---

# 第二章　版本路线与执行顺序

## 2.1 里程碑划分

| 里程碑 | 阶段名称 | 主要成果 | 公开 API |
|---|---|---|---|
| M0 | 工程准备 | 基准、任务卡、公共契约、工作区 | 冻结 |
| M1 | RC.2 质量提升 | 已知缺陷、体验问题、稳定性 | 冻结 |
| M2 | Design 2.1 | 视觉精修、密度、图标、主题 | 兼容新增 |
| M3 | Enterprise Core | 树形、级联、布局、日期录入 | 兼容新增 |
| M4 | Enterprise Data | 高级表格、表单、选择器 | 兼容新增 |
| M5 | AI Workspace | 消息操作、真实流式协议、长会话 | 兼容新增 |
| M6 | Product Experience | 文档官网、四条业务场景 | 原则上冻结 |
| M7 | Compatibility | 性能、消费、兼容性、国际化 | 审批后冻结 |
| M8 | Stable Candidate | 全量回归、候选产物与交接 | 最终冻结 |

M2 至 M7 是工程里程碑，名称不代表必须发布对应 npm 版本。

M1 完成后形成 `2.0.0-rc.2 / 1.0.0-rc.2` 本地候选。后续扩展通过统一的变更集与正式候选前的最终冻结管理。

## 2.2 总体依赖关系

```mermaid
flowchart TD
    M0["M0 工程准备"] --> M1["M1 RC.2 质量提升"]
    M1 --> M2["M2 设计系统精修"]
    M2 --> M3["M3 企业基础组件"]
    M2 --> M5A["M5 AI 基础增强"]
    M3 --> M4["M4 高级数据组件"]
    M5A --> M5B["M5 真实流式与长会话"]
    M4 --> M6["M6 产品与文档体验"]
    M5B --> M6
    M6 --> M7["M7 兼容性与性能"]
    M7 --> M8["M8 正式候选验收"]
```

允许 M3、M4 与 M5 在独立文件范围内交错执行，但不得突破最多三名开发或评审智能体的并行限制。

## 2.3 建议工作量

按一个 Lead 和最多三个开发或评审智能体估算。

| 阶段 | 独立任务数 | 建议有效工作日 |
|---|---:|---:|
| M0 | 1 | 1–2 |
| M1 | 6 | 3–5 |
| M2 | 7 | 5–8 |
| M3 | 6 | 6–12 |
| M4 | 8 | 10–15 |
| M5 | 7 | 8–12 |
| M6 | 6 | 6–10 |
| M7 | 6 | 5–8 |
| M8 | 3 | 3–5 |
| **合计** | **50** | **约 8–13 周，含部分并行** |

此处为排期估算。实际进度以验收结果为准，禁止为赶进度降低标准。

---

# 第三章　多智能体协同开发规范

## 3.1 角色与工作区

Lead（集成负责人，本 Captain）：唯一集成与验收角色，管理分支、worktree、端口、公共配置、生成文件与串行合并。

开发/评审智能体最多 3 名并行（Agent A/B/C），各持独立任务编号、分支与 worktree，只在任务卡 allowed_paths 内修改文件。

- 主工作区 `H:\MyCodeSpace\FitUI`（dev-vite8）保留 1.x 源码与 v2 提升后的仓库根，只读对照，不在其中开发。
- 每个 worktree 在其根目录独立 `pnpm install`，独立 node_modules/产物/缓存，禁止链接共享 node_modules。
- 分支命名 `fit2/<任务号小写>-<英文名>`；worktree 统一 `.worktrees/<任务号小写>`；集成 worktree `.worktrees/integration`，集成分支 `fit2/n00-integration`。
- 合并只由 Lead 在集成 worktree 串行执行 `merge --no-ff`；禁止开发智能体自行合并。
- 禁止 `git add .`；禁止修改其他任务的验证证据。
- gate-logs 只读门禁证据归档沿用既有 Lead 制度（`*.log` 与 `*.sha` 可 `git add -f`）。

## 3.2 端口分配

Playwright 同时启动 Playground、Gallery、Admin、AI Workspace、Migration 五个服务，按整组端口分配：

| 角色 | Dev | Docs | Playground 测试 | Gallery | Admin | AI | Migration | Docs Preview | AI Mock |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Lead | 5500 | 5501 | 5502 | 5503 | 5504 | 5505 | 5506 | 5507 | 5508 |
| Agent A | 5510 | 5511 | 5512 | 5513 | 5514 | 5515 | 5516 | 5517 | 5518 |
| Agent B | 5520 | 5521 | 5522 | 5523 | 5524 | 5525 | 5526 | 5527 | 5528 |
| Agent C | 5530 | 5531 | 5532 | 5533 | 5534 | 5535 | 5536 | 5537 | 5538 |

每组末尾 9 号端口留给独立消费浏览器测试。Lead 在 M0 统一维护端口环境变量：

```text
FIT_PLAYGROUND_PORT / FIT_DOCS_PORT / FIT_TEST_PORT / FIT_GALLERY_TEST_PORT
FIT_ADMIN_TEST_PORT / FIT_AI_WORKSPACE_TEST_PORT / FIT_MIGRATION_TEST_PORT
FIT_CONSUMER_BROWSER_PORT / FIT_DOCS_PREVIEW_PORT / FIT_AI_MOCK_PORT
```

最后两个变量由 M0 和 M5 补充接线。现有文档测试中固定的 5356、5358、5359、5379 端口改为支持环境变量覆盖，未设置时保留历史默认值。端口冲突由 Lead 重新分配；禁止结束不属于本任务的进程。

## 3.3 文件所有权

以下文件和目录统一由 Lead 管理：

```text
AGENTS.md
package.json
pnpm-lock.yaml
pnpm-workspace.yaml
tsconfig.json
vitest.config.ts
playwright.config.ts
.github/
.husky/
.changeset/
packages/ui/package.json
packages/ai/package.json
docs/superpowers/api/
docs/superpowers/decisions/
docs/superpowers/tasks/TASKS.md
```

以下内容实行单一写入者制度：全局导出及生成文件；共享主题和公共类型；语言字典；全局测试配置；性能与视觉基准；VitePress 导航；公开包构建和导出映射。

组件智能体可本地运行构建验证，但只提交任务卡允许的源文件。跨组件生成文件、包清单和计数断言由 Lead 在集成时统一生成、审阅和提交。

---

# 第四章　M0 工程准备

## N00 — Lead 初始化与契约冻结

**优先级 P0，必须首先完成。**

### 工作内容

- [ ] 核对 `git status --short --branch`、最新 SHA、现有 worktree。
- [ ] 创建集成分支及独立 worktree。
- [ ] 确认 Node 24、pnpm 10.27.0 和全部冻结依赖。
- [ ] 执行独立依赖安装。
- [ ] 复跑 API 冻结及关键测试，记录当前已有问题。
- [ ] 按本方案创建后续任务卡和里程碑清单。
- [ ] 完成端口环境变量接线。
- [ ] 为设计系统、企业组件、AI 协议和发布验收分别建立 ADR。
- [ ] 建立新增 API 审批清单。
- [ ] 将上一轮评审中的十张截图作为人工评审参考，另行建立可重复生成的正式视觉基准。

建议新增以下决策：

| 编号 | 内容 |
|---|---|
| ADR-013 | 下一阶段版本、任务、权限、工作区与端口 |
| ADR-014 | 深海青视觉精修、密度与兼容性 |
| ADR-015 | 企业基础组件及公共接口 |
| ADR-016 | 高级表格、表单与选择器扩展 |
| ADR-017 | AI 工作台协议及状态管理 |
| ADR-018 | 兼容性、性能与最终候选验收 |

### 基准验证

```powershell
chcp 65001

node --version
pnpm --version

git status --short --branch
git worktree list

pnpm install --frozen-lockfile
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:unit
```

同时核对原有：41 组基础组件、14 组 AI 组件、API 冻结基线、现有视觉基准和性能基准。

**验收条件**：基准差异已解释，工作区依赖完整，所有任务卡明确 allowed_paths、依赖关系、端口和验收条件，方可派发 M1。

---

# 第五章　M1 RC.2 缺陷修复与体验提升

本阶段禁止新增或修改公开 Props、Events、Slots、Exposes 和导出类型。

## N01 — 表格加载状态修复（P0）

范围：`packages/ui/src/table/` 及 Table 单测、E2E、视觉与无障碍测试。

已确认问题：首次请求期间，加载图标、空数据说明及重置按钮同时出现。

状态契约：

| loading | 数据 | 预期 |
|---|---|---|
| true | 空 | 仅显示加载状态 |
| true | 非空 | 显示刷新状态，保留数据 |
| false | 空 | 显示空数据或 empty 插槽 |
| false | 非空 | 正常显示数据 |

必测行为：慢请求 3 秒期间无空状态文案；加载时空状态重置按钮不进入 Tab 序列；加载后零条记录显示 empty 插槽；数据刷新保持行内容与选中状态；loading 切换无重复事件；保留 `aria-busy`。

## N02 — 订单管理应用体验修复（P0）

范围：`apps/admin-example/` 及对应测试。

桌面：表单顶置标签模式下主要区域占满宽度；联系人/电话/状态/日期双列对齐；操作位置稳定；优先级仅突出高优先级与异常值；请求失败有错误与重试入口；保存期间防重复提交。

移动（<768px）：订单摘要布局（订单号/金额/状态/编辑入口）；客户/商品/日期入可展开详情；保留选择、批量、排序、分页；筛选默认展示关键词其余可折叠；编辑抽屉单列；不依赖 Hover。

不得直接删除已有表格测试；移动端测试改为断言等价业务行为，桌面保留原断言。

验收：390px 无横向滚动；首条订单金额状态可见；地址输入框宽度 ≥95%；非法电话保存后焦点回错误字段；Esc 关闭后焦点回原编辑按钮。

## N03 — AI 工作台首屏与移动交互修复（P0）

范围：`apps/ai-workspace-example/`。

视口：≥1200 三栏；768–1199 两栏（检查器可收起）；<768 单栏聊天，会话/检查器抽屉化。使用可用视口高度控制聊天区、列表独立滚动、输入区常驻底部、适配安全区域与动态视口高度；低频操作收入更多菜单；输入区支持多行/附件/发送/停止；关闭侧栏恢复焦点。

验收（冷启动 390×844，未主动滚动）：消息输入与发送按钮完整可见；首屏不被会话列表占满；消息历史可滚动；会话可切换新建；无横向溢出。真机软键盘验证单独记录，浏览器模拟不作为真机证据。

## N04 — 表单与弹层一致性专项（P1）

范围：Input、Select、Textarea、DatePicker、TimePicker、Dialog、Drawer、Popover、Tooltip。

核查：disabled/readonly/loading 一致；错误状态与焦点环不互相覆盖；嵌套弹层 Esc 最上层优先；开关后焦点位置正确；边缘定位不遮挡主要操作；不可见弹层不留可聚焦元素；暗色/品牌色/Teleport 主题继承；监听器观察器定时器卸载清理。先出问题清单，再对可复现缺陷逐项提交失败测试；不重写整个弹层体系。

## N05 — 测试稳定性与发布文档修复（P0）

- Avatar fallback 明暗两条不稳定测试：用本地确定性失败资源替代 `invalid.example.com`；Playwright 用同源 404 route.fulfill；保留真实加载失败/图标回退/文本回退/重试行为；两主题各连续 5 次；不加任意等待、不延长超时掩盖。
- 文档修复：修正根 README 仍标 alpha 的错误；统一 README/安装页/快速开始/FAQ/更新日志版本说明；标明本地候选与公开安装状态；提供 tarball 完整安装步骤；明确 Vapor、普通 Vue 宿主与 SSR 的已验证边界；清理面向使用者的内部任务编号。安装说明须在完全独立项目中实际执行成功。

## N06 — RC.2 集成验收（Lead）

前置 N01–N05：API 冻结差异 0；完整单测与覆盖率；三引擎四视口完整 E2E；明暗视觉与无障碍全过；真实消费验证；五应用与文档构建；固定 Changesets 流程形成 RC.2 本地版本；记录包大小、SHA256、版本与验收代码 SHA。直接沿用现有 rc 预发布状态；Changesets 结果与目标不一致时保留证据由 Lead 调查，禁止伪造版本。

---

# 第六章　M2 设计系统精修

## 6.1 设计方向

保留深海青主色：浅色 `#0F766E`、暗色 `#2DD4BF`；正文 14/22；辅助 12/18；控件高度 28/36/44；间距 4px 基础；控件圆角 6、卡片 10、弹窗 12；焦点环 2px 外偏移 2px；动效 120/180/240ms。全部通过现有 Token 实现；方向为清晰、克制、低干扰、高信息密度，减少无谓边框/阴影/多层容器/语义色堆叠。

## 6.2 任务拆分

| 编号 | 任务 | 交付 |
|---|---|---|
| V01 | 设计审计及样板 | 问题矩阵、明暗对照、样板页 |
| V02 | 主题和密度体系 | Token、Provider、密度变量 |
| V03 | 基础控件精修 | Button、Input、Select、Checkbox 等 |
| V04 | 数据与反馈精修 | Table、Card、Tag、Alert、Empty 等 |
| V05 | 弹层、导航与动效 | Dialog、Drawer、Dropdown、Menu、Tabs |
| V06 | 官方图标资源 | 可按需消费的图标数据及文档 |
| V07 | 全库视觉验收 | 状态矩阵、应用对照、回归基准 |

V01 先行：六个代表场景（按钮输入组合/高密表格/完整表单/抽屉嵌套弹层/AI 消息输入/含加载空错成功的业务页），各提供明暗版本；Lead 评审冻结规范后其余照样板实施，禁止自创新品牌色、阴影、圆角、字体。

V02 密度体系：`FitDensity = 'compact' | 'default' | 'comfortable'`（经 Provider 提供），默认 default 行为不变；显式 size 优先；density 管布局间距（表格单元格/表单项/菜单行距/卡片内边距）；嵌套 Provider 局部覆盖；Teleport 继承；虚拟行高必须与滚动计算一致。建议初始值：单元格纵内边距 6/12/16；表单项间距 12/16/24；卡片内边距 12/16/24；动效不变。

V03–V05 全库精修按类别分配文件，同一组件目录禁止多智能体同时修改；逐项检查状态覆盖（默认/悬停/激活/聚焦/禁用/只读/加载/成功警告错误/长文本/极短/空内容/图标基线/尺寸/明暗/品牌色/减少动效）；禁止全局覆盖样式修复单组件、禁止无解释 !important。

V06 官方图标：复用内部图标数据，经公开子路径提供（`@fit-ui/icons/search` 风格），首批 ≥48 常用图标，24×24、currentColor、来源与授权记录、单图标导入、不默认全量注册；对生成器、导出、声明、Tree Shaking 增独立测试。

V07 视觉验收：新增 390 移动业务、768 平板、明暗交互态、文档首页、高密表格表单、品牌色、AI 工作台、长文本英文环境；所有视觉变化须提交前后截图、影响说明与人工评审结果；禁止批量刷新快照。

---

# 第七章　M3 企业基础组件补齐

| 任务 | 组件 | 要点 |
|---|---|---|
| B07 | FitTree | 展开/单选多选/复选半选/联动与严格/禁用/异步加载（AbortSignal）/过滤/自定义节点/键盘/受控；key 严格身份；重复 key 开发告警；禁用节点不参与可操作全选；折叠不清选择；过滤不改用户展开状态；单节点单加载任务；失败可重试；迟到响应忽略；load 签名 `(node, signal) => Promise<FitTreeNode[]>`；抽取树索引/扁平化/祖先查找/复选计算工具 |
| B08 | FitTreeSelect | 依赖 B07；单选多选/搜索/标签折叠清空/懒加载/回显/无结果失败重试/Form 校验/键盘；值为 key、键数组或 null；多选去重键数组；未加载节点用已选标签映射回显；复用 Tree 数据工具与 Overlay，禁止复制树渲染 |
| B09 | FitCascader | 任意层级/异步子节点/点击展开键盘/路径搜索/清空/回显/禁用/checkStrictly 可选非叶/失败重试；首版单路径 `(string|number)[] \| null`；默认仅叶可选；切换上级清除失效下级；异步返回不覆盖新路径 |
| B10 | FitLayout | Header/Aside(collapsed)/Main/Footer；嵌套布局；侧栏宽度与折叠宽度可配置；主区独立滚动；移动抽屉由参考应用组合 FitDrawer 实现；语义化 header/aside/main/footer；禁止全局 body 样式侵入；避免嵌套多 main 地标 |
| B11 | 日期时间直接录入 | DatePicker/DateRangePicker/TimePicker 增 `editable?: boolean`（默认 false 保持按钮触发）；YYYY-MM-DD / HH:mm:ss；范围双输入框；粘贴/修改/清空/Enter 确认/Escape 取消；失焦完整校验；非法保留文本并显示错误不写模型；合法经既有 update/change 一次提交；空值沿 null 契约与 clearable；复用现有日期工具禁止 UTC 偏移；遵循 min/max/disabledDate/disabledTime/step；测闰年跨年月末倒序区间 IME 组合输入快捷选择 Form 重置 |
| B12 | 集成验收（Lead） | 公开入口/导出/字典同步/数量与示例断言/自动导入/子路径 CSS/类型独立消费/最小示例/API 增量冻结清单；每组新增组件 ≥5 个独立用途公开示例 |

---

# 第八章　M4 高级表格与企业表单

| 任务 | 内容 | 硬约束 |
|---|---|---|
| T01 | Table 内部职责拆分 | 先加行为保护测试，再依次提取 selection/sort/columns+width/tree+expand/virtual；每次一个职责一提交；公开 API、DOM 语义、视觉基准不变；不改变 rowKey 稳定性、数组引用替换约定、受控语义、事件顺序、虚拟回退条件 |
| T02 | 列筛选 | `filters/filterMultiple/filterMethod` 列配置；`v-model:filters`、`remoteFilter`、`filter-change`、`clearFilter()`；同列 OR、跨列 AND；默认精确匹配；远程只通知不重排；空筛选=不筛；取消还原未提交；完成后单次事件；分页回第一页由业务负责 |
| T03 | 多级表头 | `children` 列树；叶列定数据列；最大层级定表头高度；父 colspan/叶 rowspan；隐藏重算；无可见子列父级不渲染；分组列用独立 `FitTableColumnGroup` 类型承载 key；分组列不得兼任选择/展开/索引列 |
| T04 | 多列排序 | `multipleSort?: boolean` + `v-model:sortStates` + `sort-states-change`（复用 FitTableSortState[]）；默认关闭行为不变；用户选择顺序定优先级并显示序号；升/降/取消循环；条件相同保持原始顺序；支持远程；多列只用新数组契约；空值排末尾 |
| T05 | 可编辑表格 | editor 作用域插槽 + 受控编辑位置（rowKey×columnKey）；点击/键盘进入；Enter 提交/Escape 取消/Tab 提交并下一可编辑格；同步异步校验；失败保草稿；编辑中防重复提交；表格不改业务行对象，提交交旧值/新值/行键/列键；编辑控件复用 Input/InputNumber/Select/DatePicker，不在 Table 内硬编码 |
| T06 | 响应式列与组合矩阵 | `responsive?: FitGridBreakpoint[]`（未设恒显；断点控制可见；hidden 与显式隐藏优先；断点切换重算固定列偏移与分组表头；不丢排序筛选；提示隐藏列仍有生效筛选）；组合能力矩阵覆盖固定列+筛选、多级表头+固定列、虚拟+单元格合并、虚拟+不定高展开、树形+远程排序、编辑+虚拟（移出窗口先结束编辑）、受控选择+分页（保留稳定行键） |
| T07 | Form 企业级增强 | 动态数组字段增删重排；条件字段卸载清理注册；异步校验只取最新；深层路径错误定位；提交期间防重复；上传中阻止提交（走 Form 自定义校验组合，不依赖 Upload 内部）；resetFields 与外部模型替换；错误摘要与首错定位；可选 fill 布局（默认关，FormItem 内容区控宽；短枚举/开关/复选不强制铺满） |
| T08 | Select 与远程搜索稳定性 | 先补行为保护测试（约 1031 行），再提取选项归一化/搜索/键盘导航/虚拟列表；远程连续变化丢弃过期结果；search 事件正确处理 IME；空态/失败态/重试一致；多选标签折叠删除上限；已选值不在当页保留业务显示信息；键盘跨虚拟窗口激活项可见；一万选项 DOM 受控；关闭卸载清理异步；网络请求由业务发起并提供应用层范例 |

---

# 第九章　M5 AI 工作台与真实协议

## 9.1 架构边界

```mermaid
flowchart LR
  UI["FitUI AI 受控组件"] --> Store["Workspace Store"]
  Store --> Transport["应用层 Transport"]
  Transport --> Mock["确定性模拟流"]
  Transport --> SSE["HTTP 流式适配器"]
  SSE --> Local["本地测试服务"]
  SSE --> Backend["可选业务后端"]
```

公共组件不得内置模型厂商 SDK、保存 API Key、默认请求外部模型、处理业务鉴权或绑定特定数据库。

## 9.2 任务拆分

| 任务 | 内容 | 要点 |
|---|---|---|
| A10 | 消息操作与失败恢复 | 工具重试/回答重试/重新生成语义拆分；失败消息下展示"重新生成回答"；完成消息支持复制/反馈/重新生成；仅后端支持时展示"重试工具"；同操作不多次生成；保留原始问题；中断失败保留已有内容；错误紧邻消息；BubbleList 增受控操作插槽（默认不渲染）；ToolCall 可选重试显示（默认不变） |
| A11 | 应用层流式协议抽象 | `src/api/{transport,mock-stream,http-stream,event-parser}.ts`；`WorkspaceTransport.run(request, onEvent, signal)` + `dispose()`；request 含 requestId/conversationId/messageId/prompt/attachmentIds；事件流：thinking/tool/chunk/sources/suggestions/done/error/aborted；现有 MockStreamEvent 迁移复用；每事件强制关联请求标识；chunk 带递增 seq 过滤重复迟到；状态机 pending/streaming/completed/error/cancelled（error/cancelled/completed → pending 仅经重新生成）；禁止终态写入旧消息 |
| A12 | 真实 HTTP 流式适配器 | 浏览器标准 fetch/ReadableStream/TextDecoder/AbortController，零新增运行时依赖；`POST /api/chat/stream` SSE 事件 JSON；正确处理 UTF-8 多字节跨片、单读多事件、事件跨块、LF/CRLF/空行/注释、非 2xx、非法 JSON、流提前结束、主动取消、会话切换、重复过期事件、无终止事件断开；默认不自动重发完整请求；显式续传基于请求 ID+已收序号且需后端支持；业务地址可配置，默认仍本地模拟 |
| A13 | 本地可重复 HTTP 服务 | Node 内置 HTTP；仅监听本地；使用分配端口；覆盖正常流/慢流/断流/错误/重复分片/迟到分片/工具调用/来源引用；可验证停止生成后连接关闭；测试后明确关闭；零外部网络/账号/密钥；验收必须走真实 HTTP，不得只测浏览器内定时器 |
| A14 | 长会话性能 | 已知 3000 条同流更新+滚动明显掉帧。顺序：初始历史限量→按需向上加载→已有消息 DOM 稳定→同帧合并文本更新→避免全量深层 watch→保留历史插入前阅读锚点→仅底部自动跟随。可选窗口化渲染默认关闭，完整 DOM 流程保留；启用须验证变高测量/图片代码块高度/历史插入滚动/聚焦保留/选中文本稳定/新消息提示与回底/`role="log"` 语义；不达标保持关闭并阻断在实验分支 |
| A15 | Markdown 渲染专项 | 保留稳定前缀缓存；未变高亮块不重复高亮；连续分片同帧合并；生成中保文本可读滚动稳定，完成后完整解析与最终高亮；保留链接协议限制与转义策略；不新增默认 Markdown 运行时依赖。新增测试数据：100KB 普通文本、100KB 单代码块、500KB 持续流式代码、多表格混合、中英 Emoji 跨片围栏；最终输出须与同文本一次性渲染一致 |
| A16 | AI 工作台整体验收 | 全流程：新建会话→输入→附件→发送→流式→工具→来源→停止→重新生成→模拟失败→恢复→切换会话→加载历史→返回；模拟与 HTTP 两种模式各跑一遍；验证切换/删除/卸载后旧请求不污染当前页面 |

---

# 第十章　M6 真实业务场景与文档产品化

四条核心业务验收场景（NX- 前缀避免历史编号冲突）：

| 编号 | 场景 | 核心组件 | 流程 |
|---|---|---|---|
| NX-P01 | 权限与组织管理 | Tree、TreeSelect、Table、Drawer、Form | 加载部门→异步展开→搜索→查看成员→编辑用户部门→多选角色→权限父子联动半选→保存失败重试 |
| NX-P02 | 订单录入 | Cascader、DatePicker、Select、Upload | 创建订单→搜索客户→省市区→合法/非法日期录入与修正→商品行→附件上传→上传中禁止提交→保存返回列表 |
| NX-P03 | 复杂报表 | 多级表头、筛选、多列排序、编辑、虚拟滚动 | 100 行常规/10000 行大数据/50000 行压力；分组表头/筛选/排序/固定列拖宽/单元格编辑/保存失败恢复/合计/分页与虚拟双模式/移动摘要布局。50k 仅测量与风险记录 |
| NX-P04 | 订单 AI 助手 | Table、Drawer、BubbleList、Sender、Sources | 选订单→AI 分析抽屉→生成摘要→查看来源→跟进建议→用户确认后建议入备注草稿→手动保存。AI 输出只进可检查草稿，不自动改/提交业务数据 |

四条流程优先复用现有参考应用，避免维护四套相似项目。

## DX01 文档官网升级

继续 VitePress + 独立 Vapor Playground。首页信息结构：品牌与产品价值→快速开始/组件/AI 入口→可交互业务演示→基础与 AI 能力展示→主题编辑器与明暗预览→架构与按需说明→已验证性能数据→兼容性与版本状态→更新日志与贡献入口。保留搜索/导航/深链；首屏真实组件效果；不堆术语；不展示虚构用户数/下载量/客户/百分比；移动首屏操作入口清晰；基础与 AI 文档分类隔离。

## DX02 组件文档统一升级

统一结构：组件名与用途/适用场景/快速使用/基础示例/常见组合/交互状态/实际业务示例/Props/Events/Slots/Exposes/CSS 变量/键盘与无障碍/常见问题/已知限制。保留源码查看、复制、独立打开、Props 调试。重点补齐：Table 多功能组合兼容矩阵；Form 异步校验/动态字段/上传联动；Select 远程竞态；Tree 受控；日期录入行为；AI 流式中断与失败恢复；完整复制后依赖与样式导入。示例仅用公开包接口，公开示例必须过独立构建测试。

---

# 第十一章　M7 兼容性、国际化与性能

## Q10 国际化扩展

保留 zh-CN/en-US；新增类型化字典覆盖：`<FitConfigProvider locale messages>`；深层可选覆盖类型；只覆盖提供字段，其余回退当前内置；未知语言保持中文回退；新组件补齐中英文案；嵌套 Provider 局部覆盖；AI 包经自身 Provider 传递 AI 字典；不为现有公开语言接口新增必填字段；保留既有类型构造示例证明旧代码无需修改。

## Q11 外部项目消费矩阵

| 场景 | 验收 |
|---|---|
| Vapor + Core / Vapor + AI / Vapor + Core + AI | 必须通过 |
| 子路径按需引入 / 根入口全量样式 / 自研自动导入 / 按需图标 | 必须通过 |
| 普通 Vue 宿主 / SSR | 实测并标记结果 |
| Nuxt | 独立探针，未验证时明确说明 |

兼容夹具独立外部消费：独立目录装真实 tarball、不用源码别名、不依赖 workspace 链接、TS 检查、生产构建、真实浏览器样式与交互验证。普通宿主与 SSR 不过时记录复现/版本/原因/替代已验证接入方式，不得宣称正式支持；禁止为兼容测试向发布包加 VDOM 回退或互操作插件。

## Q12 性能公平对照

独立竞品基准项目，与自身回归门禁分离。首轮 Element Plus；竞品依赖由 Lead 在隔离项目冻结精确版本与锁文件并记录 Vue/构建器/浏览器版本；竞品依赖不得进公开包。用例：Button 首挂 1000、状态更新 1000、Input 更新 500、普通表格 1000×10、排序 10000 行、虚拟表格 50000×10、Select 搜索 10000 选项、Form 校验 100 字段、Dialog 开关 100 次、按需构建（Button/Select/Table/Form）。方法：同设备同浏览器、生产构建、同数据字段数视区功能；首屏/交互/更新分测；预热 5 次正式 30 次；记录中位数、P95、内存变化、DOM 数、JS/CSS gzip；区分是否含 Vue 运行时；不可比项单独说明；性能测试独占设备不与完整 E2E/构建并行；任一方失败保留失败记录，禁止选择性删数据。

## 性能门槛（贯穿）

- 既有稳定基准中位数退化 ≤10%。
- 无关组件不得进单组件消费产物；不引入无关样式。
- 不允许关功能换对照结果；新增性能目标先建可重复基准。
- 除批准的新增能力外，首屏资源增长逐项解释。
- 长会话持续滚动平均帧耗时 ≤20ms、P95 ≤33.3ms（固定环境后判定）。

## Q14 无障碍与响应式全面审计

WCAG 自动检测+人工键盘验证：Tab/Shift+Tab 顺序、Escape 焦点、Enter/Space/方向键/Home/End、多层浮层焦点陷阱、表单错误定位关联、Tree/TreeSelect/Cascader 键盘、表格排序筛选语义、虚拟列表可访问名称位置、AI 消息播报与流式状态、200% 缩放、明暗对比度、减少动效。验收：axe serious/critical 为 0；新增 moderate/minor 登记评估；正文对比 ≥4.5:1、大字号与控件边界 ≥3:1；覆盖既有四档视口并加查 320px 与 1920px 关键页。axe 通过不等同完整读屏验收。

## Q15 兼容性与工程最终审计

冻结依赖状态、API 增量兼容、TS 声明完整性、双包独立消费、私有依赖泄漏、图标与主题按需、文档示例完整度、SSR 探针、浏览器实际兼容矩阵、已知问题限制、生命周期清理、迁移指南与 1.x 迁移案例回归。交付 `compatibility-final.md` 与 `public-api-audit.md`。

---

# 第十二章　M8 正式候选与最终交付

## S01 最终 API 冻结（Lead 独立执行）

1. 保存 RC.2 API 基线；2. 对比当前源码与旧基线；3. 差异逐条匹配已批准 ADR 与任务卡；4. 检查既有公开属性是否变必填；5. 检查事件载荷与触发语义；6. 检查组件子路径仍可用；7. 旧消费示例验证向后兼容；8. 无未批准差异后更新冻结基线；9. 复跑冻结检查差异为 0。禁止先刷新基线再判断兼容。

## S02 完整发布候选验收（Lead，干净独立空闲环境）

`git status --short`、`git diff --check`、`pnpm install --frozen-lockfile`、`pnpm verify:release`（现有 23 项检查全部保留，新增检查接入统一执行器）、`pnpm test:perf:scenarios`。验收矩阵：Lint 0 错；格式全过；类型 0 错；API 0 未批准差异；单测全过；Statements/Lines ≥95%、Functions ≥97%、Branches ≥90%、公共工具行覆盖 ≥95%；已交付组件文档 100%；公开示例独立构建通过率 100%；Chromium/Firefox/WebKit 三引擎 × 四档视口 E2E；明暗视觉及新增关键视口通过；无障碍 0 失败 0 serious/critical；CSS 按需无无关组件样式；消费测试必选组合全过；四条业务流程全过；性能门槛全过；发布包无私有运行时依赖与 workspace 协议残留。矩阵可分段执行，但每步记录同一受验 SHA、环境、退出码与实际结果。

## S03 本地正式候选与交接

目标 `@geniusmanyxh/fit-ui@2.0.0`、`@geniusmanyxh/fit-ai@1.0.0`。正式候选前重估冻结的 Vue 3.6 RC；升依赖需独立 ADR+独立验证分支+完整回归；上游阻塞则停最新合格 RC 并标记阻断原因。交付：本地候选 tarball、包大小与 SHA256、完整更新日志、API 增量记录、兼容矩阵、性能报告、视觉评审报告、四场景验收报告、已知限制、下阶段建议、全部任务交付与评审记录。候选停留在本地集成分支；禁止自行推送、打正式 tag、发布 npm、部署网站。

---

# 第十三章　派发顺序与并发限制

每批最多三个开发或评审任务，顺序（Lead 执行派发）：

```
00: N00（Lead）
01: N01 表格加载 | N02 订单体验 | N03 AI 移动端
02: N04 表单弹层 | N05 测试稳定与文档 | （评审）
03: N06（Lead 验收）
04: V01 设计样板
05: V02 密度主题 | V06 图标资源 | （评审）
06: V03 基础控件 | V04 数据反馈 | V05 弹层导航
07: V07 视觉验收
08: B07 Tree | B10 Layout | A10 消息操作
09: B08 TreeSelect | B09 Cascader | A11 协议抽象
10: B11 日期录入 | A12 HTTP 适配 | A13 本地服务
11: B12 集成（Lead） | A14 长会话 | A15 Markdown
12: T01 表格拆分 | T07 Form | T08 Select
13: T02 筛选 | A16 集成验收 | （评审）
14: T03 多级表头 | NX-P01 | NX-P02
15: T04 多列排序 | NX-P04 | （评审）
16: T05 编辑 | DX01 官网 | （评审）
17: T06 响应式列 | DX02 文档 | （评审）
18: NX-P03 报表 | Q10 国际化 | Q11 消费矩阵
19: Q12 性能对照 | Q14 无障碍 | （评审）
20: Q13 性能优化
21: Q15 最终审计
22: S01 API 冻结
23: S02 完整验收
24: S03 候选交付
```

并发约束：T01–T06 按编号串行；B08 在 B07 验收后启动；A12/A13 使用 A11 冻结的协议；A14 限 BubbleList、A15 限 Markdown 目录，公共消息类型 Lead 统一维护；NX-P01/P02/P04 开发前 Lead 分配独立页面目录，路由与共享 Store 接入 Lead 串行完成；DX02 不得与在改同文档页组件任务并行写；Q12 测量时暂停其他高负载检查；test:package、test:treeshake、test:consumer 同一工作区串行；各阶段发布候选门禁 Lead 独占执行。某项阻塞只暂停依赖项，其余继续推进。

---

# 第十四章　强制 TDD 与任务卡制度

## 14.1 每项任务固定执行流程

读取任务卡与相关 ADR → 阅读现有组件/测试/文档 → 列目标行为与兼容约束 → 写失败测试 → 确认因行为缺失失败 → 最小实现 → 测试通过 → 内部重构 → 类型/样式/生命周期检查 → 浏览器操作与视觉验证 → 文档示例 → 任务范围提交 → 需求符合性评审 → 工程质量评审 → Lead 集成与回归。

纯文档/审计任务用事实核查、链接验证、示例构建或审计复现替代无意义的功能失败测试。

## 14.2 任务卡必填字段

id / title / priority / milestone / status / branch / worktree / base（真实 SHA）/ depends_on / allowed_paths / public_api_changes / new_dependencies / acceptance。发布前 Lead 必须把 base 替换为真实提交 SHA 并填实际分配端口组。复杂功能拆多个可独立验证、可独立回退的小提交；禁止一次提交整个阶段。

## 14.3 开发智能体本地检查

每次提交前：git status --short、git diff --check、pnpm lint、pnpm format:check、pnpm typecheck 及本任务单测。组件测试示例 `pnpm exec vitest run --maxWorkers=2 packages/ui/src/table/`；浏览器测试示例 `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --workers=1 tests/e2e/components/n01.spec.ts`；涉移动交互加 chromium-mobile-390 项目。按修改类型追加验证：组件行为→定向单测+E2E；样式→视觉+无障碍+明暗；公共类型→类型消费+声明审计；新增组件→构建/生成器/Tree Shaking/样式消费；文档代码块→test:package+示例独立构建；共享工具→相关组件回归；AI 流式→取消/异常/迟到/切换/卸载；性能→原基准+新场景；版本发布配置→完整 verify:release。

---

# 第十五章　双轮评审及防误判

## 15.1 第一轮：需求符合性

逐条回答：目标行为全完成？失败/空数据/边界遗漏？超范围修改？默认行为改变？未批准 API？测试真验行为？用户操作符合预期？任一必要项不过即退回。

## 15.2 第二轮：工程质量

Vapor 原生实现、TS 类型安全、响应式正确性、事件重复触发、定时器异步监听清理、键盘无障碍、主题 Token 使用、复杂度可维护性、包体积按需、文档示例真实性、实际测试结果。评审者必须独立复跑至少一个核心行为与必要回归。

## 15.3 十六条禁止事项

不读卡开发；删测试换通过；无故 skip/todo/only；降覆盖阈值；批量刷新截图基准；随意更新性能基准；硬编码未批准颜色；无说明 any/忽略类型错误；绕过 Vapor 体系；擅自升级依赖；改他人任务文件；模拟数据冒充真实服务；仅凭构建成功称交互完成；扩超时掩盖竞态；先刷 API 基线再称兼容；未经授权推送/发布/部署。

## 15.4 阻塞处理

立即记录并报 Lead 的情形：需改卡外文件；需新增依赖；公开 API 与冻结契约冲突；旧测试与新需求预期冲突；无法保持向后兼容；同一缺陷两轮有证据修复仍未解决；性能或视觉明显回归；环境导致无法真实性验证。报告含失败命令、退出码、最小复现、根因、已试方案与建议处置。禁止"应该没问题/理论上可以/预计通过"。

---

# 第十六章　进度、交接与交付报告

## 16.1 任务状态机

BACKLOG → READY → IN_PROGRESS → READY_FOR_REVIEW → SPEC_REVIEW → QUALITY_REVIEW → ACCEPTED；允许任意非终态进 BLOCKED / CHANGES_REQUESTED。只有 Lead 可标 ACCEPTED。

## 16.2 任务交付报告

`docs/superpowers/reports/<任务号>-report.md`，含：任务编号/分支/worktree/基准 SHA/受验代码 SHA；原始需求与复现步骤；根因分析或设计依据；实际修改文件；API 与兼容影响；失败与通过测试证据；浏览器与视觉证据；性能与体积变化；两轮评审结果；未解决风险；Git 提交记录；最终状态。Lead 另交 `<任务号>-review.md`（独立验证与实际合并 SHA）。

## 16.3 阶段验收报告

每里程碑 Lead 输出 m0-baseline.md、m1-rc2-acceptance.md、m2-design-acceptance.md、m3-enterprise-core-acceptance.md、m4-enterprise-data-acceptance.md、m5-ai-workspace-acceptance.md、m6-product-experience-acceptance.md、m7-compatibility-acceptance.md、m8-stable-candidate-acceptance.md。持续维护 TASKS.md（唯一任务状态清单）、PROGRESS.md（阶段真实进度）、HANDOFF.md（最新交接/下一任务/阻塞项）、decisions/（架构与公开接口决策）、gate-logs/（按仓库制度归档验证证据）。交接须保证新智能体可从文件恢复状态，不依赖聊天上下文。

---

# 第十七章　可直接复制给 Lead 的启动指令

你是 FitUI 2.0 下一阶段全面优化升级的 Lead 集成负责人，依据本方案工作。历史基准 dev-vite8 @ 53fe7db，Core 2.0.0-rc.1、AI 1.0.0-rc.1。

先读：AGENTS.md、docs/superpowers/HANDOFF.md、docs/superpowers/PROGRESS.md、docs/superpowers/tasks/TASKS.md、docs/superpowers/decisions/ ADR-001..012、docs/superpowers/reports/rc1-acceptance.md、docs/superpowers/specs/design-system.md 及本方案全文。

先核对当前真实 Git 状态与已有文件；如分支已推进，不覆盖后续提交，先核对差异并更新实际基准。

第一步只启动 N00 工程准备；将本方案完整归档至 docs/superpowers/plans/fitui-2.0-next-stage-upgrade-plan.md；按方案建立 ADR-013..018 契约文件、完整任务清单与各阶段任务卡；优先细化核验 N00–N06 执行计划（allowed_paths、依赖、真实基准 SHA、测试场景、执行命令、验收条件）。

开发用独立分支与 worktree；集成分支 fit2/n00-integration、集成工作区 .worktrees/integration；最多 3 名开发/评审智能体并行；单任务单写入者；公共配置、依赖、锁文件、生成入口、API 冻结基线由 Lead 管理；严格执行冻结工具链、纯 Vapor、TDD、真实浏览器验证、双轮评审。

不同时启动全部阶段：先工程准备，再 RC.2 修复，随后按依赖推进企业组件、AI 与正式候选。阻塞时记录证据、只暂停依赖任务、其余继续。每里程碑完成提交实际验收报告并同步 TASKS/PROGRESS/HANDOFF。禁止推送远程、合并至 dev-vite8 或 master、发布 npm、打正式 tag、部署线上。最终交付停留在本地集成分支；所有完成结论必须有实际执行证据。
