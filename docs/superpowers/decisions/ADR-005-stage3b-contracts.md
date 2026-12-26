# ADR-005 — 阶段 3B 启动契约（浮层 / 消息队列 / Vapor 指令 / 表单集成）

- 状态：Accepted（Lead，阶段 3A 合并后、3B 派发前发布）
- 前置：ADR-001（工具链）、ADR-002（阶段 1 契约）、ADR-003（阶段 2 公共件）、
  ADR-004（阶段 3 通用纪律：设计参考 / 画廊分片 / 生成产物 / 端口 / 协同）
- 适用：C05（Input/InputNumber/Textarea）、C06（Dialog/Drawer/Loading）、
  C08（Alert/Message/Notification）；后续浮层类组件（Select/Tooltip/Dropdown 等）沿用第 2/4 节

## 1. 任务与端口分配

| 任务 | 组件                                                  | 迁移基线（inventory 行号） | dev  | test | gallery_test |
| ---- | ----------------------------------------------------- | -------------------------- | ---- | ---- | ------------ |
| C05  | FitInput / FitInputNumber / FitTextarea               | 57 = 27+14+16（L31-33）    | 5110 | 5330 | 5340         |
| C06  | FitDialog / FitDrawer / FitLoading                    | 19 = 3+12+4（L34-36）      | 5111 | 5331 | 5341         |
| C08  | FitAlert / FitMessage(+Host) / FitNotification(+Host) | 19 = 5+8+6（L40-42）       | 5112 | 5332 | 5342         |

- base = 3A 合并后的 integration tip（实际 SHA 见 Lead 派发消息）。
- 端口经 env 显式注入：`FIT_PLAYGROUND_PORT` / `FIT_TEST_PORT` / `FIT_GALLERY_TEST_PORT`
  （ADR-004 第 4 节全部纪律沿用：沙箱外、同 worktree 串行、先查 LISTENING）。

## 2. 公共浮层模块（Lead 预置，接口冻结）

计划 L1526 由 C06「交付公共浮层管理」、L1529 要求 C08 依赖「已冻结的浮层接口」
并行开发。为解除串行依赖，**Lead 预置最小浮层模块并冻结接口**；C06 负责在
Dialog/Drawer/Loading 中集成验证（焦点管理、嵌套层级、滚动锁恢复），
C08 只读消费。冻结后的接口变更须经 Lead 批准并以本 ADR 补记。

位置：`v2/packages/ui/src/overlay/`（**无 component.meta.ts**）。
已核实生成器 `scanComponents` 跳过无 meta 目录（internal/generators/src/index.ts
L66-70），故 overlay 不进组件清单、不产生公开导出；组件经相对路径
`../overlay/index` 内部消费（同 C04 form/context.ts 先例）。

冻结接口（`overlay/index.ts`）：

```ts
/** 模块级 z-index 分配器：基数 2000（首次分配 2001），每次调用 +1。浮层禁硬编码 z-index。 */
export function nextZIndex(): number

/** body 滚动锁：模块级计数，归零恢复原 overflow；scope dispose 时自动解锁未释放的锁。 */
export function useScrollLock(): { lock(): void; unlock(): void }
```

主题继承规则（强制）：

- 所有 Teleport 浮层**根节点**必须绑定 `useConfig().teleportProps`
  （`@fit-internal/composables`，含 `data-fit-theme` 与品牌色 style；
  config-provider.vue L52-57 / config-context.ts L23-24）。
- 无 Provider 时 useConfig 回落 light（config-context.ts L29-31 注释）——
  暗色浮层验收必须在 FitConfigProvider 子树内挂载浮层/宿主。
- overlay 模块**不含 CSS**：遮罩、定位、动画样式归各组件 `style/index.css`
  （`.fit-` 前缀 + `--fit-` 变量 + 明暗两套语义，ADR-004 第 1 节）。
- 焦点圈定（focus trap）与关闭后焦点还原属 C06 组件实现，不进 overlay 模块。

## 3. 消息 / 通知队列契约（冻结）

1.x 实证（packages/fit-ui/utils/tsHooks/useMessage.ts）：每条消息
`createApp + h + mount`（L167-194，禁）、grouping 靠 DOM class 判断（L141-150，禁）。
2.0 方案（计划 L304「Vapor 消息宿主与响应式队列」）：

- **模块级响应式队列**：`message/queue.ts`、`notification/queue.ts`（C08 所有）。
  队列项含 id / type / content / duration / showClose / grouping 计数等纯数据。
- **API**：`useMessage()` 返回 `{ message, success, warning, info, danger, closeAll }`；
  `message(options)` 入队并返回句柄 `{ close(): void }`。
  `useNotification()` 同构，另有 `position`（top-right/top-left/bottom-right/bottom-left）。
- **宿主组件**：`FitMessageHost` / `FitNotificationHost` 渲染队列，
  Teleport 到 body 且根节点绑定 teleportProps（第 2 节）；计时器（duration）
  由宿主管理，卸载时全部清理；**宿主必须显式挂载在应用模板中**（破坏性变更，
  组件文档与 R01 迁移指南必须写明），且置于 FitConfigProvider 子树内。
- meta：message 目录主组件名 `FitMessage`（单条展示），exports 含
  `FitMessageHost` / `useMessage`；notification 同构；alert 无宿主。

破坏性变更清单（冻结，R01 迁移指南收录）：

| 1.x                        | 2.0                                      | 理由                              |
| -------------------------- | ---------------------------------------- | --------------------------------- |
| 自动 createApp 挂载        | 显式挂载 Host                            | 纯 Vapor、无隐式应用实例          |
| `dangerouslyUseHTMLString` | 移除（插槽/自定义内容替代）              | XSS 面收敛                        |
| `duration: 'notime'`       | 移除；`0` = 不自动关闭（默认 showClose） | 类型收敛为 number                 |
| type `'warn'` / `'error'`  | `'warning'` / `'danger'`                 | 对齐 FitColor 语义                |
| `msg` 字段                 | `content`                                | 2.0 命名统一                      |
| `appendTo`                 | 移除（统一 Teleport body）               | 自定义容器暂不支持，遗留 R01 评估 |
| grouping DOM class 判重    | 队列内 type+content 相等合并（计数递增） | 禁 DOM 状态读取                   |

## 4. Vapor 自定义指令（rc.20 源码实证）

- 签名（runtime-vapor.d.ts L469）：
  `VaporDirective = (el, value?: () => V, argument?: () => A, modifiers?) => cleanup | void`。
  **VDOM 对象式指令（mounted/updated/…）在 Vapor 模板中 warn 并跳过**
  （runtime-vapor.esm-bundler.js L11630-11634），禁止沿用 1.x 写法。
- 调用时机：setup 期一次性调用（applyDirectivesToElement L11626-11649）；
  `value` 是 getter，**响应式更新须指令内部自建 `renderEffect`/`watch` 读取 `value()`**；
  返回的 cleanup 自动经 `onScopeDispose` 注册，须停止自建 effect 并清理 DOM 附加物。
- compiler-vapor 支持自定义指令（genCustomDirectives），setup 绑定 `vLoading`
  命名即可在模板用 `v-loading`。
- C06 Loading 双形态（计划 L305）：`vLoading` 函数指令 + `FitLoading` 组件；
  指令形态用于任意容器覆盖，组件形态用于独立展示。

## 5. C05 表单集成

- 消费 `FORM_ITEM_CONTEXT_KEY`（`ui/src/form/context.ts`，C04 已合并入 integration）：
  `errorId / describedBy / status / size / disabled / validate`；
  消费模式参照 `checkbox`（inject 空安全 + props 优先）。
- blur/change 按 FormItem `trigger` 触发 validate；错误态绑定
  `aria-invalid` + `aria-describedby`（errorId/describedBy）。
- 中文输入法（阶段验收 L1534）：compositionstart/end 期间不更新 model、不触发
  validate，compositionend 后一次性提交；e2e 须含 IME 用例。
- InputNumber：稳定 ID（禁实例 UID，计划 L297）、显式输入状态、步进键盘
  （ArrowUp/Down）、精度与边界 clamp。

## 6. 3A 教训（任务卡强制项）

1. **a11y 用例必须入库** `tests/accessibility/components/c0X.spec.ts`
   （C02 major：报告 7/7 实为基线数，用例未提交）。
2. 浏览器自检需临时接线画廊 app.vue 时，**交付前必须 `git checkout` 还原**，
   app.vue 禁提交（Lead 专属，ADR-004 第 2 节）；sections/c0X.vue 照常交付。
3. 视觉判决 `threshold: 0`（默认 0.2 掩盖淡色缺陷）；**Playwright 1.66
   `--update-snapshots` 默认模式=missing（只补缺失、不覆盖既有）**——重生成
   必须先删 PNG 再跑，并核 diff/目验新基准（3A 收尾实证，补记于第 8 节）。
4. 新文件先 `pnpm exec oxfmt`（绝对路径）；`import.meta.env.DEV` 须规范成员表达式。
5. 图标：公开消费路径决策留 R01（ADR-004 第 6 节）；C08 沿用 C03 先例可内联
   必要图标（报告记录清单）。

## 7. 生成产物与基准纪律

沿用 ADR-004 第 2/3 节，无例外：任务分支只经生成器再生成并提交自己分支结果；
Lead 每次合并后统一重生成（build:ui/build:ai → 工作区干净）；画廊整页与
playground 主题基准归 Lead；子代理只新增自己 `visual/components` 基准。

## 8. 补记（3A 收尾与阶段 4 预批准，Lead）

1. **3A 合并后基准重生成判决（提交 5fb5a1c）**：gallery/playground 明暗 4 张为
   16 组件分片 + 48 条示例索引的合法内容增长（目验新基准）；c04 明暗 2 张为
   合并后画廊 CSS 集合变化致分片高度 1404→1405 的 **1px 均匀布局漂移**
   （diff 图实证整块位移、内容零变化），判合法集成漂移由 Lead 重生成。
   重生成后 `pnpm test:visual` 11/11、明暗差异 2265120>0。
   **组件分片基准虽归任务所有，集成期漂移经 Lead 判决后可由 Lead 重生成**，
   判决证据（diff 图/目验）必须入提交信息或报告。
2. **阶段 4 公共件预批准**（任务卡已载明，评审重点核对越界）：
   - C07 新增 `ui/src/overlay/position.ts` 纯函数定位工具（computePosition），
     接口经 Lead 评审冻结后 C11 复用；overlay/index.ts 冻结接口不变。
   - C09 仅新增 apps/benchmark Table 两场景（13.7），禁改既有场景/公共配置。
   - Q01 仅允许 playwright.config.ts 新增 globalSetup 字段 + 新增
     tests/e2e/global-setup.ts（docs 构建一次共享），其余公共配置禁改。
   - C11/D03 等引入新第三方依赖一律先经 Lead 批准（锁文件 Lead 专属）。
3. **阶段 4 端口**：C07 5113/5333/5343、C09 5114/5334/5344、C10 5115/5335/5345、
   C11 5116/5336/5346、D03 5117/5337/5347（preview 5357）、Q01 5118/5338/5348
   （AGENTS.md 第五节端口表同步）。
4. **computePosition 契约扩展（4A 收尾，C07 inline 缺陷修复 f9251df，Lead 合并
   1540a1e）**：`computePosition` 新增可选第 6 参 `options: FitPositionOptions = {}`，
   唯一字段 `clampToViewport?: boolean` **默认 true**——原 5 参调用行为逐位不变，
   teleport 浮层路径不受影响。inline（teleport=false）文档流定位**必须传
   `clampToViewport: false`**：跳过 flip 与视口夹取，浮层相对锚定位、随文档滚动。
   背景：Lead 整页画廊验收发现锚在折叠线下方（c07 锚 y≈9081 > 视口 900）时，
   先夹取进视口再减锚原点得巨大负 top（实测 -8074.95px），浮层飞整页页顶；
   组件自身 locator 截图先滚入视口掩盖了缺陷（整页 fullPage 不滚动才暴露）。
   回归测试修复前 FAIL（top=-8215px）→ 修复后 PASS（top=-34px），unit 770。
   **C11 Select 等复用方遵循同一契约**：teleport 形态用默认值，inline 形态传
   false；评审按本条核对。
