# C01 基础按钮与图标样板 — 评审结论

评审方式：独立评审智能体两轮（需求符合性 + 工程质量），全部门禁在评审 worktree 独立复跑（非照抄交付数字）。
分支：fit2/c01-button · 评审 HEAD：08109ba · 基线：beb3c80（fit2/integration）
结论：**ACCEPTED**（2 个 minor 记录在案，无 blocker/major，建议集成期顺手修正措辞）

## 第一轮（需求符合性 / 架构一致性）

对照任务卡 `docs/superpowers/tasks/C01.md`、ADR-001/002/003、`specs/design-system.md` 与计划 4/5/6.5/9.6 章逐项核验，73 个改动文件全部核对 allowed_paths。

- **FitButton / FitButtonGroup**（`v2/packages/ui/src/button/`）：
  - 5 变体 × 6 语义色全组合；默认 neutral/outline/md、原生 `type="button"`。
  - sm/md/lg = 28/36/44px（CSS `--fit-control-height-*`）；生效值优先级
    显式 props > ButtonGroup 上下文 > ConfigProvider（仅 size）> 默认，单测逐项覆盖。
  - loading：`aria-busy`/`aria-disabled`、spinner 替换图标插槽、保持可聚焦、onClick 阻断；
    disabled 走原生属性；block/dashed 状态类；图标插槽 `aria-hidden`。
  - `defineExpose({ focus, blur })` 有宿主组件回归测试（expose-host.vue）；
    `:focus-visible` 2px 焦点环 + 2px 外偏移，颜色随语义色。
  - ButtonGroup `role="group"`、size/color/variant/disabled 上下文继承、
    相邻描边合并 1px 边框、两端圆角；`disabled` 显式 `default: undefined`
    绕过 Boolean casting（有专项回归单测）。
- **FitIcon**（`v2/packages/ui/src/icon/`）：icon 对象优先；name 仅解析显式注册表
  （registerIcons/getRegisteredIcon，未注册告警渲染空图标，不静默回退）；
  size 14/16/20/24 经 `data-size` 映射 `--fit-icon-size-*`；`fill: currentColor`；
  label → `role="img"` + `aria-label`，缺省装饰性 `aria-hidden="true"`、`focusable="false"`；
  body 经 sanitize.ts 白名单清洗；模板 ref 以 `{ flush: 'sync' }` watchEffect 保证首帧渲染。
- **FitDivider**（`v2/packages/ui/src/divider/`）：horizontal/vertical × solid/dashed/dotted；
  水平文字插槽 + left/center/right；垂直忽略文字并标注 `aria-orientation="vertical"`；
  根节点 `role="separator"`。
- **@fit-internal/icons**：22 个图标模块（≥12 达标），package.json 零依赖、
  `sideEffects: false`、`"./*": "./src/icons/*.ts"` 子路径按需导出；
  抽查 check/loading/settings 均统一 `0 0 24 24` viewBox、currentColor、2px 线宽、round 端点，
  且有契约单测全量断言（含 body 无 script/on*/href 安全断言）。
- **目录齐备**：三组件均有 index/vue/types/component.meta/style/examples/**tests**；
  button 5 个示例（basic/variants/sizes/loading/group），icon/divider basic；
  全局入口/resolver/vite 产物由生成器再生，`resolver/vite/theme.ts` 零手改。
- **画廊**（`tests/fixtures/component-gallery/src/app.vue`）：5×6 变体×语义色矩阵、
  尺寸/图标插槽/虚线/块级、交互状态（计数/禁用/loading 切换）、分组继承、
  Icon 尺寸/label/注册表/图标集、Divider 全形态（7 个 separator 与 e2e 计数一致）；
  `data-testid="gallery-theme-toggle"`、初始主题读 URL `?theme=`。
- **浏览器测试**：e2e/accessibility/visual 三套 `components/gallery.spec.ts` 均
  `test.use({ baseURL: FIT_GALLERY_TEST_PORT })` 覆盖画廊宿主，helpers 相对导入
  internal/testing barrel，符合 ADR-003 第 4/5 节。
- **文档页**：button/icon/divider 三页覆盖计划 9.6 全部 16 项验收清单
  （不适用项明确标"无"）；DemoFrame `demo="core/<dir>/<name>"`、
  DemoPanel controls `{key,label,type,options,default}` 契约一致；
  Props/Events/Slots/Exposes/CSS Variables 表与源码实现逐项核对无出入。
- **Lead 三项裁定复核**：
  1. `v2/packages/ui/package.json`（提交 2424f3a）：确为 `internal/build/src/index.ts`
     L204-243 的 exports 同步产物（dev→src / publishConfig→dist）；本评审独立复跑
     `pnpm build:ui` 后 `git status` 干净，幂等成立。裁定维持。
  2. 视觉快照落盘 `tests/visual/__snapshots__/visual-chromium/gallery-{light,dark}.png`：
     snapshotPathTemplate 路径偏差，仅新增文件、未触碰 D02 基准。裁定维持。
  3. 提交 08109ba：button.md 74 行 + divider.md 30 行 + icon.md 24 行改动，
     对称 64+/64-，纯 Markdown 表格对齐；另含交付报告措辞更正。核实无误，不重复立案。
- 第一轮无 blocker/major。

## 第二轮（工程质量 / 安全 / 测试）

- **Vapor 纯度**：`v2/packages/ui/src` 全量 grep
  `defineComponent|getCurrentInstance|vaporInteropPlugin|h(|render(|instance.proxy|$el|any` 零命中；
  三组件均 `<script setup lang="ts" vapor>`；inject 经 `hasInjectionContext()` 守卫。
- **配色纪律**：组件/画廊 CSS 零硬编码色值，全部引用 `--fit-` 语义 token；
  唯一 `#8b5cf6` 命中位于 P02 基线 `config-provider/examples/basic.vue`
  （primary-color prop 演示用法，非本任务改动，不立案）。
  交互态经 color-mix 派生；soft 前景向文字主色收敛 20% 保 AA（提交 24cf744，
  a11y 套件明暗两主题复跑零 serious/critical 佐证）。
- **安全**：sanitize.ts 元素+属性双白名单、递归清洗、live 集合 Array.from 快照防漏检、
  parsererror 守卫；单测覆盖 script/foreignObject 整棵移除、onclick/href/style 剔除、
  嵌套 g 递归、恶意 body 不落 DOM。
- **类型与文档**：props 类型完备、中文 JSDoc；meta 契约与 ADR-002 一致。
- **测试质量**：单测覆盖回退链、Boolean casting 回归、expose、响应式切换、
  安全清洗与图标契约；e2e 用合成 click 验证 loading 守卫、force click 验证原生
  disabled，覆盖到位。

### 问题清单

- **minor-1**：`docs/superpowers/reports/C01-report.md` L95 设计参考写
  "hover 85%/active 75%"，实际 `button/style/index.css` 的 active 混合比例为 **70%**
  （hover 85% 一致）；且 neutral 变体交互态向 `--fit-color-bg-surface` 收敛而非
  text-primary（CSS 注释已说明）。该报告是后续组件的冻结设计参考，数字表述应与代码一致，
  建议冻结前修正措辞。不影响功能与 AA 验收。
- **minor-2**：`v2/packages/ui/src/icon/registry.ts` L20 的 `console.warn` 无开发环境
  守卫（如 `import.meta.env.DEV`），生产构建同样告警，与任务卡/文档"开发期告警"措辞
  不完全一致。行为可接受（误用提示），非阻断。
- **观察-1**（不立案）：嵌套 ButtonGroup 不继承外层组上下文；任务卡未要求，可作后续增强。
- **观察-2**（不立案）：e2e 复跑中 firefox-tablet-768 的
  `tests/e2e/fixture-host.spec.ts:18`（P03 既有用例，非 C01 文件）出现 1 次 flaky
  重试通过；建议集成期留意该用例稳定性。

## 独立复跑门禁（评审 worktree，串行，FIT_TEST_PORT=5314 / FIT_GALLERY_TEST_PORT=5324）

| 门禁                  | 结果                        | 备注                                                                                                                    |
| --------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `pnpm test:unit`      | **124/124**（14 文件）      | 全绿                                                                                                                    |
| `pnpm lint`           | **0 警告 / 0 错误**         | 181 文件 / 96 规则                                                                                                      |
| `pnpm typecheck`      | **通过**                    | vue-tsc --noEmit，exit 0                                                                                                |
| `pnpm build:ui`       | **通过（4 组件）**          | 复跑后 git status 干净，幂等验证成立                                                                                    |
| `pnpm test:package`   | **48/48**（5 文件）         | 全绿                                                                                                                    |
| `pnpm test:treeshake` | **8/8**                     | 全绿                                                                                                                    |
| `pnpm test:e2e`       | **132/132**                 | 131 首跑通过 + 1 flaky 重试通过（见观察-2），3 浏览器 × 4 视口                                                          |
| `pnpm test:a11y`      | **5/5**                     | 画廊明暗 axe 零 serious/critical + AA 对比度                                                                            |
| `pnpm test:visual`    | **4/4**                     | gallery/theme 明暗基准均稳定                                                                                            |
| `pnpm format:check`   | **仅 2 个基线豁免文件失败** | `packages/ai/src/full.ts`、`packages/ai/src/generated/whitelist.ts`（integration a415a95 已修复）；本任务文件零格式问题 |

复跑后工作区干净（HEAD 仍为 08109ba，无业务代码改动）。

## 结论

需求符合性与工程质量两轮均无 blocker/major；全部门禁独立复跑通过；
2 个 minor（冻结参考数字措辞、告警 dev 守卫）记录在案，建议集成期顺手处理，不阻断验收。

**ACCEPTED**

## 复核补记（第二评审实例，独立门禁复跑佐证与补充发现）

另一评审实例在同一 worktree 对本报告结论做了第二次独立门禁复跑
（非浏览器套件沙箱内、浏览器套件沙箱外串行，FIT_TEST_PORT=5314 / FIT_GALLERY_TEST_PORT=5324），
实测数字与上表一致：unit 124/124、lint 0/0（181 文件）、typecheck exit 0、
build:ui 4 组件且构建后 git status 干净、treeshake 8/8、e2e 132/132（3.6m，本轮无 flaky）、
a11y 5/5、visual 4/4（未更新基准）、format:check 仅上述 2 个基线文件失败。
test:package 首跑 46/48（2 失败，日志截断未捕获用例名），随后连续两次完整复跑均 48/48，
判定偶发（疑 Windows 文件系统时序/临时目录竞争），与上表 48/48 一致，不立案；
建议集成期留意该套件在 Windows 的稳定性。
另抽查证实 minor-1：button/style/index.css 交互态 active 混合比例为 70%（L72/L77 等），
交付报告"active 75%"措辞确与代码不符。

补充发现（不改变 ACCEPTED 结论）：

- **minor-3（文档误导，建议后续任务修正）**：`v2/apps/docs/components/icon.md` L12、L15-17
  指导消费者 `import { checkIcon } from '@fit-internal/icons/check'`，但该包
  `private: true` 未发布、ui 包也不依赖它，"构建时随公开产物打包"表述与实际不符。
  公开图标消费路径（发布独立包 / re-export / 内联对象指引）需在后续任务明确。
  不阻塞冻结：组件内部与画廊/单测均以相对路径按需消费，行为正确。
- **观察-3**：button/style/index.css L187 spinner 动画时长 0.8s 硬编码（非色值，
  不违反配色纪律；theme base.css 有全局 prefers-reduced-motion 降级），后续可 token 化。
- **观察-4**：各组件 types.ts 仅集中 Props 类型，Emits/Slots/Expose 未集中
  （计划 4.1 为建议项，非硬性）。

复核结论：维持 **ACCEPTED**，建议 Lead 冻结本样板为设计参考；
minor-1/2/3 与观察项移交集成期或后续任务处理，不要求本分支返工。

## 第三评审实例复跑补记（独立佐证与端口事故记录）

第三评审实例在同一 worktree（评审基线 08109ba）完成第三次独立门禁复跑，
实测数字与上表一致：unit **124/124**（14 文件，exit 0）、lint **0 警告/0 错误**
（181 文件/96 规则）、typecheck exit 0、build:ui **4 组件**且构建后 `git status`
干净（幂等再次成立）、test:package **48/48**（5 文件，本轮首跑即全绿）、
test:treeshake **8/8**、e2e **132/132**（3.6m，3 浏览器 × 4 视口，本轮零 flaky）、
a11y **5/5**、visual **4/4**（未更新基准）、format:check 仅
`packages/ai/src/full.ts` 与 `packages/ai/src/generated/whitelist.ts` 两个禁改基线
文件失败（242 文件检查）。浏览器套件沙箱外串行，
FIT_TEST_PORT=5314 / FIT_GALLERY_TEST_PORT=5324。

问题清单交叉核对：本实例独立发现与上文一致——icon.md 私有包导入指引（即 minor-3）、
registry.ts 告警无 dev 守卫（即 minor-2）、spinner 0.8s 硬编码（即观察-3）；
minor-1 经直接比对 `button/style/index.css`（success/warning/danger/info 的 active
混合比例均为 70%）与交付报告"active 75%"措辞，确认属实。
另补充两项不立案观察：组件目录无独立 `style/tokens.css`（计划 4.1 模板建议项，
组件变量以 `--_fit-btn-*` 内联于 index.css，任务卡仅要求 index.css，不违约）；
solid 变体全语义色共用 `--fit-color-on-primary` 前景（axe 明暗两主题已验证达标）。

**端口事故记录（供 Lead 集成期参考）**：本实例首次 e2e 启动即报
`http://localhost:5314 is already used`。排查确认 5314/5324 被**孤儿 vite dev
server** 占用：其命令行为 playwright webServer 命令（`pnpm --filter … dev`），
启动者父进程已消亡，进程虽 LISTENING 但对 IPv4/IPv6 回环均 ECONNREFUSED
（疑 stderr 管道随父进程消亡后阻塞）——系此前某次 playwright 运行在 Windows 上
未清理 cmd.exe→pnpm→vite 进程树所致。本实例未杀死任何进程（尝试清理时孤儿已自行
消亡）；随后端口被并行评审实例的新一轮 e2e 合法占用，本实例按纪律等待其结束并
静默 60 秒后才启动自己的套件。两点建议：① 环境 `CI=true` 使
`reuseExistingServer: !process.env.CI` 为 false，端口被残留进程占用时套件会立即
失败，集成期跑浏览器门禁前建议先确认 5314/5324 空闲；② Windows 上 playwright
webServer 清理可能残留 vite 孤儿进程，属测试基建问题，非 C01 交付缺陷，不立案。

复核结论：三次独立复跑数字一致，维持 **ACCEPTED**。
