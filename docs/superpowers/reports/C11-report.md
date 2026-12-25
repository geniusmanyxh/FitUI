# C11 交付报告 — FitSelect / FitCodeBlock

- 分支：`fit2/c11-select`（worktree `.worktrees/c11`，base `8e66a7d`）
- 任务卡：`docs/superpowers/tasks/C11.md`
- 端口纪律：dev 5116 / FIT_TEST_PORT 5336 / FIT_GALLERY_TEST_PORT 5346

## 1. 交付清单

| 组件         | 源码                                                                                                                | 单测                                 | 示例                                 | 文档                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------ | ------------------------------------ |
| FitSelect    | `v2/packages/ui/src/select/`（select.vue / types.ts / index.ts / style / component.meta.ts）                        | `__tests__/select.test.ts` 32 例     | basic / filterable / form / multiple | `apps/docs/components/select.md`     |
| FitCodeBlock | `v2/packages/ui/src/code-block/`（code-block.vue / highlight.ts / types.ts / index.ts / style / component.meta.ts） | `__tests__/code-block.test.ts` 20 例 | basic / languages                    | `apps/docs/components/code-block.md` |

- 画廊分片：`v2/tests/fixtures/component-gallery/src/sections/c11.vue`
  （Select 单选/多选/过滤 × sm/md/lg × 明暗；CodeBlock js/ts/html/css/plaintext × 明暗，
  静态摆拍保证基准稳定；`app.vue` 仅临时接线自检，交付前已还原，未提交）。
- 浏览器测试：`tests/e2e/components/c11.spec.ts`（10 用例 × 3 浏览器 × 4 视口 = 120）、
  `tests/accessibility/components/c11.spec.ts`（18 用例：6 demo × 明暗 + 4 动态交互态 + 画廊明暗）、
  `tests/visual/components/c11.spec.ts`（明暗 2 基准 `c11-light.png` / `c11-dark.png`，
  threshold: 0，未触碰他人基准）。
- 生成产物：经 `pnpm build:ui` 管线再生成（index/full/style/theme/generated/resolver/vite/package.json），未手写。
- **零新第三方依赖**：`v2/pnpm-lock.yaml` 与 `v2/package.json` 相对 base 零 diff。

提交链（`git log --oneline 8e66a7d..HEAD`）：

```
680ba6c fix(docs): select.md 无障碍节裸 <label> 文本改为引号文案，修复 vitepress 模板编译缺闭合标签
e091838 test(ui): C11 浏览器验收（e2e 场景4/键盘/IME/表单/复制、a11y 明暗展开态、visual 画廊基准）；表单示例补可访问名称
2707bc6 docs(ui): Select/CodeBlock 文档页与画廊 C11 分片（单多选/过滤×尺寸、多语言代码块）
49fdb6d feat(ui): Select/CodeBlock 元数据与示例，生成器再生成入口/清单/样式产物
45989c7 feat(ui): 新增 FitCodeBlock 代码块（自研 tokenizer 异步高亮/行号/复制反馈/明暗语义色）
504ec54 feat(ui): 新增 FitSelect 选择器（单多选/分组/搜索 IME 保护/清空/listbox 键盘/表单集成）
```

## 2. 关键设计决策

### 2.1 Select 稳定 ID 与浮层契约（ADR-005§2）

- 稳定 ID：`comboboxId = id ?? nextOverlayId('fit-select')`、
  `listboxId = nextOverlayId('fit-select-listbox')`（dialog/use-overlay 模块级计数器，
  **禁实例 UID**）；选项 id 由 listboxId 派生，`aria-activedescendant` 指向 active 项。
- 浮层复用冻结共享接线 `tooltip/use-floating.ts`：开时经 overlay `nextZIndex()`
  分配层级、`computePosition`（C07 `overlay/position.ts`，接口零改动）测量定位，
  resize/scroll（capture）重算，关闭/卸载全量清理；`teleport=false` 时内联 absolute。
- Teleport 浮层根绑 `config.teleportProps`（ConfigProvider）继承局部主题与 CSS 变量。
- 关闭路径：`useOutsideClose` 外部点击、`useEscapeStack` Esc 栈、Tab 离开
  （`skipRestore` 不抢焦点）；其余关闭后焦点还原至触发器（`restoreTarget.focus()`）。

### 2.2 Select 键盘 listbox 与 IME（ADR-005§5）

- `role="combobox"` + `aria-expanded` / `aria-controls` / `aria-activedescendant`；
  选项 `role="option"` + `aria-selected` / `aria-disabled`；分组标题不可选。
- 键盘：ArrowDown/Up 展开并循环移动 active（跳过 disabled）、Enter 选中/展开、
  Space 非搜索态开合、Home/End 首尾、Esc 关闭、Tab 关闭且不抢焦点。
  typeahead 为任务卡可选项，未实现（搜索场景由 filterable 覆盖）。
- filterable：内嵌 `input role="combobox" aria-autocomplete="list"`；
  **IME composition 期间不过滤不提交**（`compositionstart` 置标志、
  `compositionend` 一次性提交），`filterMethod` 可自定义（缺省 label 包含、忽略大小写）。
- 多选：选中后浮层保持打开、标签可移除（`remove-tag`）、`multipleLimit`
  超限阻止新增但**不截断已选值**（旧用例 9 语义保留）。

### 2.3 Select 表单集成（C04 FORM_ITEM_CONTEXT_KEY）

- `hasInjectionContext()` 守卫注入：size/disabled/status 依次继承
  prop → FormItem → ConfigProvider；`errorId` 并入 `aria-describedby`、
  错误态 `aria-invalid`；change/blur 按 FormItem trigger 调 `validate`
  （`validateEvent` 默认 true 可关）。
- `label` prop 提供 `aria-label` 可访问名称；FormItem 未传 labelId 时
  combobox 必须有自身可访问名称（第一轮 a11y 实测发现 form 示例缺失，
  已补 `label="城市"`，见 §5.1）。
- `name` prop 渲染 hidden input 参与原生表单提交。

### 2.4 CodeBlock 高亮选型：自研轻量 tokenizer（零新依赖）

- **选型**：旧版 shiki（oniguruma WASM + 语法/主题资源，MB 级异步包）不引入——
  任务卡规定新第三方依赖须 Lead 批准且锁文件 Lead 专属；自研
  `code-block/highlight.ts`（340 行正则状态机）覆盖 js/ts/html/css，
  plaintext 恒纯文本；跨行块注释/模板字符串按行拆分，token 分类
  keyword/string/number/comment/function/tag/attr/property 等。
- **异步按需**：`watch([code, language])` 内 `import('./highlight')` 动态加载；
  首帧以 `plainLines` 纯文本降级渲染，加载完成后替换为语义 token span；
  `highlightSeq` 序号竞态保护，仅最后一次变更的异步结果生效（专测覆盖）。
- **禁 v-html**：token 经 `<span>{{ text }}</span>` 插值渲染，代码中 HTML
  以文本呈现不产生真实元素（XSS 专测：`<script>alert(1)</script>`）。
- **体积证据（build:ui 产物 `v2/packages/ui/dist/`）**：
  - 高亮独立 chunk `highlight-Dtl5af7n.js`：**6779 B（gzip 2131 B）**；
  - 组件 chunk `code-block-Bgv4m_Gs.js`：4611 B（gzip 1817 B），
    内部仅 `import("./highlight-Dtl5af7n.js")` 动态引用；
  - 全 dist 检索（`grep -rl "highlight-Dtl5af7n" dist --include="*.js"`）
    唯一引用方即 code-block chunk；`index.js` / `full.js` 等入口零静态引用
    → 首屏入口不背高亮代码。
  - 测量命令：`gzip -c dist/highlight-Dtl5af7n.js | wc -c`。
  - **playground 应用产物佐证（`v2/apps/playground/dist/assets/`，压缩构建）**：
    高亮 chunk `highlight-BxHprQY9.js` **3361 B（gzip 1406 B）**；
    `code-block-Bd4w_GSN.js`（2575 B）内仅 ``import(`./highlight-BxHprQY9.js`)``
    动态引用；首屏入口 `index-CYBeZtz1.js`（108037 B）对 highlight **零引用**
    （`grep -c "highlight"` = 0），全 assets 唯一引用方即 code-block chunk。
  - treeshake matrix（`test:treeshake` 8/8 过）为 fixture 级入口裁剪验证，
    不含 C11 组件，故高亮分离以上述产物 chunk 证据为准。
- 复制：`navigator.clipboard.writeText` 优先，降级 `execCommand('copy')`
  且临时 textarea 必清理；按钮 `aria-label="复制代码"`，反馈
  `role="status"`（已复制/复制失败）2 秒复位，卸载清理计时器。
- 主题：无 theme prop，明暗由祖先 `data-fit-theme` 驱动；代码语义色为
  明暗两套 `--fit-` 变量（style/index.css），对比度达标（axe + visual 双验证）。
- `lineNumbers` 为新增能力（旧版无行号），行号 `aria-hidden` 不干扰读屏。

## 3. 迁移对照表（17 条旧用例逐条对应）

旧源码：主工作区 `packages/fit-ui/src/F{Select,CodeBlock}/__tests__/`；
新测试：`v2/packages/ui/src/{select,code-block}/__tests__/`（测试名内含"旧用例 N 对照"标注）。

**全局破坏性变更（适用所有条目，逐行不再重复）**：

- **类名体系整体更换**：旧 `f-select` / `f-select__trigger` / `f-select__tag*` 与
  `codeBox` / `codeBox-header*` / `isFullScreen` 等改为 `.fit-select*` /
  `.fit-code-block*` BEM + `is-*` 状态类；依赖旧类名的选择器/样式覆盖必须改写。
- **Select `size` 档位更名**：`small/medium/large` → `sm/md/lg`（默认 md，全局统一）。
- **Select 移除 props**（旧 `FSelect/Select.ts`）：`remote` / `remoteMethod` /
  `loading` / `allowCreate` / `collapseTags` / `collapseTagsTooltip` /
  `maxCollapseTags` / `reserveKeyword` / `defaultFirstOption` / `popperClass` /
  `tagType`。远程搜索由使用方受控更新 `options` 替代；标签恒全量展示
  （multipleLimit 控上限）；浮层样式经 `--fit-` 变量主题化，不再透传 popper class。
- **Select `placement` 收敛**：旧任意 string → `FitPlacement` 联合类型
  （C07 position.ts 冻结方位集）。
- **CodeBlock `lang` 更名 `language`**；**`theme` prop 移除**（明暗由祖先
  `data-fit-theme` 驱动）；**`showCode`（折叠）与全屏按钮移除**；
  旧 `useMessage` 全局提示改为组件内 `role="status"` 反馈（零全局依赖）。
- **CodeBlock 渲染管线更换**：shiki + `v-html` → 自研异步 tokenizer + span 插值
  （安全性增强：不再注入 HTML）；`lineNumbers` 新增。

### FSelect（13 条）

| #   | 旧用例                     | 新测试（select.test.ts）                                          | 说明                                                      |
| --- | -------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| 1   | mount with default         | L79 默认渲染：根节点 + md 尺寸档                                  | **破坏**：默认 medium→md；占位默认「请选择」保留          |
| 2   | v-model updates (single)   | L89 单选 v-model：点击选项发出 update:modelValue 与 change 并关闭 | 行为保留；新增 visible-change 断言                        |
| 3   | v-model updates (multiple) | L106 多选 v-model：逐次追加且浮层保持打开                         | 行为保留                                                  |
| 4   | size classes               | L130 尺寸类：sm/lg                                                | **破坏**：small/large→sm/lg                               |
| 5   | disabled state             | L139 禁用：is-disabled 类且点击不展开                             | 行为保留；新增 aria-disabled                              |
| 6   | clearable                  | L149 可清空：悬停显示清空按钮，点击发出 clear 并置空              | 行为保留；多选清空置 `[]` 另有专测                        |
| 7   | filterable                 | L177 可搜索：内嵌输入框存在，输入按 label 过滤                    | 行为保留；IME 保护另有专测（composition 期间不过滤）      |
| 8   | remove tag (multiple)      | L243 移除标签：点击标签关闭按钮发出 update 与 remove-tag          | 行为保留；关闭按钮补可访问名称「移除 {label}」            |
| 9   | multiple limit             | L257 multipleLimit：超限不截断已选值，且阻止继续新增              | 旧语义保留（不截断）                                      |
| 10  | disabled option            | L277 禁用选项：点击不更新值且 aria-disabled 标注                  | 行为保留                                                  |
| 11  | grouped options            | L291 分组选项：分组标题不可选，子选项正常选中                     | 行为保留（children 分组契约一致）                         |
| 12  | keyboard navigation        | L334 键盘：ArrowDown 展开并移动 active、Enter 选中、Esc 关闭      | 行为保留并扩展 Home/End/Space/Tab + aria-activedescendant |
| 13  | focus and blur events      | L398 focus/blur 事件                                              | 行为保留；新增表单 blur 校验联动专测                      |

### FCodeBlock（4 条）

| #   | 旧用例                             | 新测试（code-block.test.ts）                | 说明                                                                      |
| --- | ---------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | mount 能渲染默认标题与语言         | L41 默认渲染：默认标题「代码示例」与语言 js | 行为保留                                                                  |
| 2   | 接受 title、lang、theme 并正确渲染 | L50 接受 title/language 并正确渲染          | **破坏**：lang→language；theme prop 移除（断言根不再输出 data-theme）     |
| 3   | 语言切换不报错                     | L61 语言切换不报错且标签更新                | 行为保留；竞态保护另有专测                                                |
| 4   | 主题切换不报错                     | L69 主题随 data-fit-theme 明暗切换          | **破坏替代**：theme prop→环境主题属性驱动，替代测试断言明暗容器下渲染完整 |

其余新增行为测试（无旧对应）：高亮异步降级、plaintext 不高亮、行号/空行、
禁 v-html XSS、复制成功/失败/execCommand 降级/计时器清理、tokenizer 分类专测等。

## 4. 门禁与两轮自检证据

### 4.1 静态门禁与单测（提交落定后实测）

| 门禁                        | 结果                                                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `pnpm lint`                 | 0 warnings / 0 errors（544 文件）                                                                                        |
| `pnpm format:check`         | 681 文件全部通过                                                                                                         |
| `pnpm typecheck`（vue-tsc） | 0 错误                                                                                                                   |
| `pnpm test:coverage`        | 全局 Stmts 92.69 / Branch 85.01 / Funcs 96.46 / Lines 93.05，阈值 90/85/90/90 **全部达标**                               |
| 组件覆盖率                  | select.vue L97.43 / B80.58 / F94.55；code-block.vue 100/100/100；highlight.ts L90.22 / B87.18 / F86.67（阈值仅全局约束） |
| C11 单测                    | 52/52 通过（Select 32 + CodeBlock 20，含键盘/IME/多选必测项）                                                            |
| `pnpm build:ui`             | 生成器再生成，产物幂等                                                                                                   |
| `pnpm test:package`         | 5 文件 / 48/48 通过                                                                                                      |
| `pnpm test:treeshake`       | 1 文件 / 8/8 通过                                                                                                        |

### 4.2 浏览器验收（沙箱外、串行、先查端口；画廊相关用例在 app.vue 临时接线自检态下执行）

命令（cwd = worktree `v2/`，显式端口）：

```
FIT_TEST_PORT=5336 FIT_GALLERY_TEST_PORT=5346 \
  pnpm --filter @fit-internal/testing exec playwright test \
  --config=../../playwright.config.ts [--project=<project>] ../../tests/<dir>/components/c11.spec.ts
```

**第一轮（chromium-desktop 定向自检）**：

- e2e 2 失败：① 多选 teleport 浮层遮挡下方 multipleLimit 控件——测试脚本
  先 Esc 关闭浮层再操作（组件行为正确，非组件 bug）；② 行号断言数 6 非 5
  （示例代码实际 6 行，修正断言）。
- a11y 3 失败：form 示例 combobox 无可访问名称
  （axe `aria-input-field-name`，serious）——FormItem 上下文不提供 labelId
  且 `form/` 不在本卡 allowed_paths，修复为示例补 `label="城市"` prop
  （组件既有能力，e091838 一并提交）。

**第二轮（修复后复跑）**：

| 测试                      | 结果                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| chromium-desktop 定向     | e2e 10 + a11y 18 + visual 2 = 30/30 通过                                                                         |
| e2e 全矩阵                | **120/120 通过**（10 用例 × 3 浏览器 × 4 视口）                                                                  |
| a11y（a11y-chromium）     | **18/18 通过**（6 demo 明暗 + Select 展开态明暗 + 搜索态 + 表单错误态 + 画廊明暗，axe 零 serious/critical）      |
| visual（visual-chromium） | 首跑 `--update-snapshots` 仅生成 `c11-light.png` / `c11-dark.png`，复跑 **2/2 通过**（threshold: 0，基准零改动） |

合计浏览器用例 122 全绿（e2e 120 + visual 2；a11y 18 独立项目）。

### 4.3 `pnpm verify` 全量串行验证

**第一轮**：lint / format:check / typecheck / test:unit / build:ui / build:ai /
test:package / test:treeshake / probe:build / playground:build 共 10 步 PASS，
**docs:build FAIL**——select.md 无障碍节行文中的裸 `<label>` 文本被
vitepress 的 Vue 模板编译器视为未闭合元素（`Element is missing end tag`）。
修复：改为「移除 {label}」引号文案（commit `680ba6c`），单独复跑
`pnpm docs:build` 通过（10.66s）后重启全量 verify。

**第二轮（修复后全量重跑，交付树原样）**：

| 步骤                                                                                                                                            | 结果                                                                                                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| lint / format:check / typecheck / test:unit / build:ui / build:ai / test:package / test:treeshake / probe:build / playground:build / docs:build | **11 步全部 PASS**                                                                                                                                                                                                |
| test:e2e                                                                                                                                        | **1800 通过 / 12 失败**（1.1h）。12 个失败全部为 c11 画廊用例 × 12 项目：`gallery-c11` 不可见——画廊 `app.vue` 为 Lead 专属接线层（子代理禁改禁提交），交付树尚未接入 C11 分片，属**集成期结构性缺口**而非组件缺陷 |
| test:visual / test:a11y                                                                                                                         | verify 在 e2e 失败后中止，未执行（见下方补跑）                                                                                                                                                                    |

**浏览器步骤补跑（临时接线 app.vue 接入 C11 分片，自检后已还原、未提交）**：

| 测试                                                        | 结果                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| e2e c11 画廊用例 × 12 项目（`-g "画廊静态展示与暗色切换"`） | **12/12 通过**（1.9m）。与第二轮其余 1800 通过合并，e2e 全量 1812 用例行为全部验证通过                                                                                                                                                                                                                                                                           |
| `pnpm test:visual` 全量                                     | **21 通过 / 4 失败**（2.1m）。C11 自身明暗 2 基准与 c02–c10 全部组件基准通过；4 个失败均为**共享基准的预期集成漂移**：`gallery-light/dark.png`（整页画廊高度 13712→14502px，C11 分片接入后 +790px）与 `playground-light/dark.png`（演示索引新增 Select/CodeBlock 条目，2981→3173px）。共享基准归 Lead/P02 所有，任务卡禁触碰他人基准，须由 Lead 合并后统一重生成 |
| `pnpm test:a11y` 全量                                       | **171/171 通过**（3.2m，含 C11 的 18 例）                                                                                                                                                                                                                                                                                                                        |

结论：C11 范围内所有门禁与浏览器用例全绿；交付树上 verify 无法整体
VERIFY_EXIT=0 的两个原因均为集成期事项（app.vue 接线 + 共享基准重生成），
见 §5.2，需 Lead 合并后统一处理。

## 5. 偏差与遗留

### 5.1 浏览器验证发现并修复的问题

- form 示例 combobox 无可访问名称（axe serious）：示例补 `label="城市"`
  （§4.2 第一轮）；组件 `label` prop 能力早已具备，文档 select.md 已写明
  无 FormItem labelId 时须传 label。
- e2e 测试脚本自身的两处断言/时序问题（浮层遮挡、行号数），非组件缺陷，
  修正测试后全绿。
- verify 第一轮暴露 select.md 裸 `<label>` 文本导致 vitepress 编译失败
  （文档行文问题，非组件缺陷），修复 `680ba6c` 后 docs:build 通过（§4.3）。

### 5.2 已知偏差

- 旧 API 破坏性变更（size 更名、remote 系/collapse 系/theme 等移除）已在
  §3 逐条说明并给出替代路径，无假等价。
- typeahead 为任务卡可选项，未实现；filterable 搜索覆盖字符检索场景。
- treeshake matrix 不含 C11 fixture，高亮异步分离以 dist chunk 产物证据
  证明（§2.4）；如 Lead 需要可后续补 matrix fixture（公共文件，不在本卡路径内）。
- `app.vue` 仅临时接线自检，交付前已 `git checkout` 还原，未提交。
- **集成期遗留（需 Lead 合并后处理，非 C11 缺陷）**：
  1. 画廊 `app.vue` 接入 `C11Section`（import + 渲染，Lead 专属接线层）；
     接入前 c11 画廊 e2e/visual 用例在交付树上不可通过（§4.3）。
  2. 共享 visual 基准重生成：`gallery-light/dark.png`（画廊整页，C11 分片
     增高 790px）与 `playground-light/dark.png`（演示索引新增 2 组件，
     增高 192px；此项即使不接线 app.vue 也会因 build:ui 产物更新而漂移）。
     C11 自身基准 `c11-light/dark.png` 已入库且复验通过，未触碰他人基准。

## 6. 评审修复（C11-review NEEDS_FIXES 闭环）

针对独立评审报告 `C11-review.md`（commit `911b37c`，判决 NEEDS_FIXES）逐项
处置，TDD 红→绿；本轮全部验证日志落 `v2/gate-logs/c11-fix-*.log`
（已 gitignore，不提交）。

### 6.1 修复内容与 MINOR-2 处置

| 评审项                              | 处置                                                                                                                                                                                       | 位置            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| MAJOR-1 IME 组合期 keydown 无守卫   | `onKeydown` 在 disabled 守卫后加 `isComposing.value \|\| event.isComposing` 早退（组合期确认回车/取消 Esc 归 IME，ADR-005§5）；`useEscapeStack` 回调开头加 `isComposing` 守卫（Esc 经文档级栈绕过组件 keydown） | select.vue      |
| MINOR-1 高亮 import 无 catch        | `import('./highlight')` 链尾补 `.catch`：`seq === highlightSeq` 时 `tokenLines` 置 null，`plainLines` 纯文本兜底，消除未处理 rejection                                                         | code-block.vue  |
| MINOR-2 treeshake 无 C11 fixture    | **本轮不做**：评审认可 dist chunk 替代证据（§2.4），Lead 决定集成期补 matrix fixture（公共文件，不在本卡路径内）                                                                              | —               |

冻结文件零改动：`dialog/use-overlay.ts` / `tooltip/use-floating.ts` /
`overlay/position.ts`（Esc 守卫做在 select.vue 自身回调内）；锁文件、根配置、
他人组件与 visual 基准零 diff。修复 diff 仅 script 逻辑（+13/−4），无模板/样式变更。

### 6.2 TDD 红绿证据（单测）

- **红**（`c11-fix-unit-red.log`，新增测试后、修复前运行）：
  Tests **3 failed \| 53 passed (56)**——select 3 个新 IME 用例 FAIL；
  code-block 侧 **6 个 Unhandled Rejection "chunk load failed"**（MINOR-1 实证）。
- **绿**（`c11-fix-unit-green.log`，修复后）：C11 单测 **56/56**
  （Select 35 + CodeBlock 21，原 52 + 新增 4）。
- **全量 unit**（`c11-fix-unit-full.log`）：56 文件 **826/826 通过 EXIT=0**
  （基线 822 + 新增 4，零回归）。
- **静态门禁**（`c11-fix-static.log`）：lint 0 警 0 错（544 文件）/
  format:check 681 文件全过 / typecheck（vue-tsc）0 错。

新增单测：select.test.ts +3（组合期 Enter 不选中不关闭且
`defaultPrevented=false`；`event.isComposing` 为 true 而无 compositionstart
的场景；组合期 Esc 经全局 Esc 栈不关闭浮层）；code-block.test.ts +1
（`vi.resetModules` + `vi.doMock('../highlight')` 模拟 chunk 加载失败，
断言纯文本降级）。

### 6.3 浏览器 IME 实证（沙箱外、串行、跑前查端口）

新增 e2e 用例「IME 组合期 Enter 不误选、Esc 不误关浮层（MAJOR-1 回归）」
（`tests/e2e/components/c11.spec.ts`，10→11 用例）：

| 项目                          | 结果                    | 日志                              |
| ----------------------------- | ----------------------- | --------------------------------- |
| chromium-desktop-1440 c11 全量 | **11/11 通过** EXIT=0   | `c11-fix-e2e-chromium.log`        |
| a11y-chromium c11             | **18/18 通过** EXIT=0   | `c11-fix-a11y-chromium.log`       |
| firefox / webkit IME 用例     | **2/2 通过** EXIT=0     | `c11-fix-e2e-ime-cross-engine.log` |

本轮修复不改静态渲染（§6.1），C11 visual 基准零改动、未重跑，§4.2/§4.3
视觉结论继续有效。画廊 `app.vue` 临时接线自检后已 `git checkout` 还原，
未提交；5336/5346 端口无残留监听。

### 6.4 修复提交链（`git log --oneline 911b37c..HEAD` 代码部分）

```
8562734 test(ui): select IME 组合期键盘守卫与 code-block 高亮加载失败降级失败测试
f544d03 fix(ui): select IME 组合期 Enter/Esc 守卫与 code-block 高亮 import 失败降级
d1898a7 test(e2e): c11 IME 组合期 Enter 不误选、Esc 不误关浮层浏览器回归
```
