# 任务交付报告

## 一、任务信息

- 任务编号：P02
- 任务名称：设计系统（theme）、主题组合式 API（composables）与 FitConfigProvider
- 开发分支：`fit2/p02-theme`
- Worktree 路径：`H:\MyCodeSpace\FitUI\.worktrees\p02`
- 基准 SHA：`303c9a4aea1ea4c5fec0a3a5f50c821203b22828`
- 最终提交 SHA：`5d61db91bc31e699a851caad25430f682fecab4c`（不含本报告提交）

## 二、完成内容

### 已实现功能

1. **三级 Design Tokens（`@fit-internal/theme`）**
   - `styles/primitive.css`：Teal 色板 50→950 全 11 阶、中性色、语义基色、字体栈（Windows/macOS/中文）、间距 4/8/12/16/20/24/32/40/48、控件高度 28/36/44（默认 36）、圆角 4/6/10/12、边框 1px、焦点环 2px 偏移 2px、动效 120/180/240ms、图标 14/16/20/24、排版三档。
   - `styles/semantic.css`：light/dark 各 15 组语义色。light 由 `:root` 与 `[data-fit-theme='light']` 提供；dark 由 `[data-fit-theme='dark']` 属性驱动；无 JS 时 `prefers-color-scheme: dark` 兜底跟随 OS。
   - `styles/base.css`：全局盒模型、正文排版、焦点轮廓（引用语义主色）、`prefers-reduced-motion` 全局降级。
   - `styles/index.css`：按 primitive → semantic → base 顺序聚合，经包导出 `@fit-internal/theme/styles` 引入。
2. **主题机制定义（本任务确立，供全部组件智能体遵循）**
   - **切换机制**：根元素或任意容器上的 `data-fit-theme="light | dark"` 属性 + `semantic.css` CSS 变量切换。常量 `FIT_THEME_ATTRIBUTE = 'data-fit-theme'`，默认存储键 `FIT_THEME_STORAGE_KEY = 'fit-theme'`。组件样式一律引用语义变量，禁止硬编码颜色。
   - **首屏防闪烁**：`createThemeInitScript({ storageKey? })` 生成 ES5 IIFE 内联脚本，置于 `<head>` 中任何样式渲染前执行：读 `localStorage` → 校验非法值回退 `system` → `system` 用 `matchMedia` 解析 → 立即在 `<html>` 写入 `data-fit-theme`；异常静默，由 CSS `prefers-color-scheme` 兜底。
   - **优先级**：局部显式 `theme` prop > 上层 Provider > 全局 `setTheme` 用户设置 > OS 偏好。
   - **Teleport 浮层继承**：浮层脱离 Provider DOM 子树后 CSS 变量级联失效，须将 `useConfig().teleportProps`（`{ 'data-fit-theme': resolvedTheme, style?: 品牌变量 }`）显式 `v-bind` 到浮层根节点。
   - **品牌色派生**：`derivePrimaryPalette(color, mode)` —— 命中 Teal 色板取相邻阶（light hover/active 为 +100/+200 阶；dark hover 提亮 -100 阶、active +100 阶）；未命中色板按 HSL 亮度偏移（light -5/-9 百分点，dark +12/-10 百分点）；`on-primary` 取 `#ffffff` 与 `#102421` 中 WCAG 对比更高者，若均 <4.5:1 退回纯黑/纯白保证 ≥4.5:1。
   - **多实例隔离**：`createThemeContext({ storageKey })` 各自独立状态与持久化；嵌套 Provider 复用根状态，全局仅一个 `matchMedia` 监听，unmount / `dispose` 全量清理；SSR（无 window/document）不抛错。
3. **组合式 API（`@fit-internal/composables`）**
   - `createThemeContext(options)` / `useTheme()`：`theme`（用户选择）、`resolvedTheme`（生效 light/dark）、`isDark`、`systemTheme`、`setTheme`、`toggleTheme`、`dispose`（独立上下文停止监听与 DOM 同步；Provider 注入的上下文为无操作，根状态由 Provider 生命周期管理）。
   - `useConfig()`：`size`、`locale`、`primaryColor`、`resolvedTheme`、`teleportProps`；无 Provider 时返回可用默认值（md / zh-CN / light），此时 `resolvedTheme` 恒为 `'light'`，不跟随 OS 偏好或全局主题设置，需要主题能力须用 FitConfigProvider 包裹（已在 JSDoc 标注）。
   - 类型安全 Symbol 注入键：`THEME_STATE_KEY`、`THEME_CONTEXT_KEY`、`CONFIG_CONTEXT_KEY`。
4. **FitConfigProvider（`packages/ui/src/config-provider`，纯 Vapor SFC）**
   - Props：`theme`（light/dark/system）、`size`（sm/md/lg）、`locale`、`primaryColor`、`storageKey`。
   - 根 Provider 创建全局主题状态并同步 `<html>` 属性；嵌套 Provider 注入复用，支持逐项覆盖且不向外层泄漏。
   - `primaryColor` 按生效主题派生 `--fit-color-primary/-hover/-active/-on-primary` 并随主题切换自动重算。
   - `defineExpose({ teleportProps })`；`display: contents` 包装层不破坏布局。
   - `examples/basic.vue`、`examples/dark.vue` 明暗两套真实示例；`component.meta.ts` 为占位结构（待 P01 元数据规范对齐）。

### 新增或修改的公开 API

- `@fit-internal/theme`：`FitThemeMode`、`FitResolvedTheme`、`FitSize`、`FitColor`（primary/neutral/success/warning/danger/info）、`FitVariant`（solid/outline/soft/ghost/text）类型；`FIT_THEME_ATTRIBUTE`、`FIT_THEME_STORAGE_KEY` 常量；`normalizeHex`、`contrastRatio`、`derivePrimaryPalette`、`FitPrimaryPalette`；`createThemeInitScript`、`ThemeInitScriptOptions`；样式子路径导出 `./styles`。
- `@fit-internal/composables`：`createThemeContext`、`useTheme`、`useConfig`、`ThemeState`、`ThemeContextOptions`、`FitConfigContext`、`FitTeleportProps`、三个注入键。
- `ui`：`FitConfigProvider`、`FitConfigProviderProps`（经 `config-provider/index.ts` 导出，全局入口按规范留待元数据生成器统一接线）。

### 组件及主题支持情况

FitConfigProvider 完整支持 light/dark/system 三模式、明暗品牌色派生、嵌套覆盖、Teleport 继承与多实例隔离。theme/composables 为后续全部组件提供统一主题基座。

### 文档更新内容

本报告；机制定义（属性名、存储键、优先级、teleportProps 用法）已写入本报告第二节，供 Lead 汇总进设计规范。

## 三、修改范围

### 新增文件

- `v2/packages/theme/src/`：`types.ts`、`constants.ts`、`color.ts`、`init-script.ts`、`styles/{primitive,semantic,base,index}.css`
- `v2/packages/composables/src/`：`theme-context.ts`、`config-context.ts`、`keys.ts`
- `v2/packages/ui/src/config-provider/`：`index.ts`、`config-provider.vue`、`types.ts`、`component.meta.ts`、`style/{index,tokens}.css`、`examples/{basic,dark}.vue`
- `v2/tests/unit/theme/`：`tokens.test.ts`、`color.test.ts`、`init-script.test.ts`、`use-theme.test.ts`、`types.test.ts`、`mock-match-media.ts`
- `v2/tests/unit/config-provider/`：`config-provider.test.ts`、`helpers.ts`、`basic-host.vue`、`nested-host.vue`、`consumer.vue`、`overlay.vue`、`teleport-host.vue`

### 修改文件

- `v2/packages/theme/package.json`：新增 `./styles` 导出；移除未使用的 vue devDependency（theme 零运行时依赖）。
- `v2/packages/theme/src/index.ts`：导出上述公开 API。
- `v2/packages/composables/package.json`：新增 `@fit-internal/theme: workspace:*` 依赖（vue 移入 dependencies）。
- `v2/packages/composables/src/index.ts`：导出上述公开 API。

### 删除文件

无。

### 是否涉及公共接口

是：新增 theme/composables 内部包公开 API 与 FitConfigProvider 组件 API；未改动任何既有组件的对外行为。

### 是否涉及依赖变更

是：`composables/package.json` 新增 workspace 依赖 `@fit-internal/theme`。**`v2/pnpm-lock.yaml` 未随提交更新**（公共锁文件不在本任务 allowed_paths 内，已还原为基线版本），详见第五节风险。

## 四、测试证据

以下命令均在 `v2/` 目录内实际执行（Node 24 / pnpm 10.27.0）：

- 实际执行的测试命令：`pnpm test:unit`（即 `vitest run`）
- 单元测试通过数量：**69/69 全部通过**（theme 43：tokens 12 + color 8 + init-script 7 + use-theme 12 + types 4；config-provider 22；基线 vapor-probe 4 保持通过）
- 覆盖率：未采集（本阶段验收标准为行为断言全绿；覆盖率工具 `test:coverage` 已就绪）
- 类型检查结果：`pnpm typecheck`（`vue-tsc --noEmit -p tsconfig.json`）0 错误
- 静态检查结果：`pnpm lint`（oxlint）0 错误 0 警告；`pnpm format:check`（oxfmt）全部通过
- 构建结果：`build:ui`/`build:ai` 为 P01 占位脚本，本任务不涉及；基线 `probe:build` 未受影响
- 明暗模式截图：本阶段无浏览器截图（Playwright 视觉验证属 P03）。明暗正确性由以下实际运行的断言覆盖：
  - CSS 产物检查：`semantic：light 15 组语义色（:root 与 [data-fit-theme=light]）`、`semantic：dark 15 组语义色由 data-fit-theme 属性驱动`、`semantic：无 JS 时 prefers-color-scheme 兜底跟随 OS 暗色`
  - 运行时 DOM 断言：`resolvedTheme 写入目标元素 data-fit-theme 并随切换更新`、`渲染 display:contents 包装层并携带 data-fit-theme，注入默认配置`、`theme prop 响应式更新，system 跟随 OS 变化`、`主题切换时品牌变量随生效主题重算`
  - 防闪烁脚本：`无存储时 system 跟随 OS（亮/暗）`、`存储 light/dark 优先于 OS`、`非法存储值回退 system`、`支持自定义存储键`
  - Teleport：`浮层根节点携带 Provider 主题属性与品牌变量`、`主题切换时浮层属性与品牌变量响应式更新`
  - 清理与隔离：`unmount 移除 matchMedia 监听`、`嵌套 Provider 复用根状态，仅一个 matchMedia 监听`、`消费者调用 dispose 不停掉全局监听（注入上下文为无操作）`、`双应用不同 storageKey 状态与持久化互相隔离`、`dispose 移除 matchMedia 监听且停止 DOM 同步`、`SSR（无 window/document）不抛错且模式解析可用`
- 浏览器测试结果：属 P03 范围，未执行。
- 按需加载验证结果：`test:treeshake` 为 P01 占位；本任务保证 theme 样式经独立 `./styles` 子路径导出、composables/theme 均为纯 ESM 无副作用入口，为后续树摇验证提供条件。

## 五、风险及依赖

1. **锁文件需 Lead 集成时重新生成**：`composables/package.json` 新增了 `@fit-internal/theme: workspace:*`，但公共锁文件 `v2/pnpm-lock.yaml` 不在本任务允许修改范围内，已还原为基线。集成合并后必须执行 `pnpm install` 重新生成锁文件，否则 CI 的 frozen-lockfile 安装会失败。本地验证是在已安装 node_modules 的环境中完成的，全部结论有效。
2. **ui → composables/theme 为相对路径导入**：任务约束禁止修改 `ui/package.json` 增加依赖，`config-provider.vue` 暂以相对路径导入两个内部包源码。待 Lead 集成时改为 workspace 依赖导入（`@fit-internal/composables`、`@fit-internal/theme`），并纳入构建打包策略（内部包不得泄漏到发布产物）。
3. **component.meta.ts 为占位结构**：待 P01 元数据规范定稿后对齐字段；组件尚未接入 ui 全局入口/自动导入映射（按规范由生成器统一产出）。
4. **Playwright 明暗截图与视觉回归**：依赖 P03 测试基座，本任务以 jsdom 断言 + CSS 产物检查覆盖明暗行为。
5. **行尾说明**：本 worktree 已设置 `extensions.worktreeConfig=true` 且 `core.autocrlf=false`，v2 内新文件统一 LF。`git status` 中其余基线文件的 M 标记为行尾归一产生的幻影差异（`git diff` 内容为空），未纳入任何提交。
6. **破坏性变更**：无（均为新增能力，未触碰既有组件行为）。

## 六、提交记录

| Commit SHA | Commit Message |
| --- | --- |
| `6006d607784a52de2aacca2ad377774b99947103` | feat(theme): 建立 FitUI 2.0 三级设计令牌与主题基础能力 |
| `c85eebbaa36d182cdcf8af0837c08b0deef4def0` | feat(composables): 提供主题与全局配置组合式 API |
| `7034153fc0bb29d3be994f04d9930b7a69f867c9` | feat(config-provider): 实现 FitConfigProvider 纯 Vapor 组件 |
| `192e819c7e948062bd00a2e2da6689dddf8f2d6a` | docs(P02): 提交任务交付报告 |
| `03bc53ac65bf8832c254c7fad2aa0830666c4a1d` | fix(config-provider): 补齐嵌套 theme 继承链并将注入上下文 dispose 改为无操作 |
| `5d61db91bc31e699a851caad25430f682fecab4c` | feat(theme): 新增 FitColor 与 FitVariant 公共类型及类型联合测试 |
| （本报告更新提交） | docs(p02): 更新交付报告记录评审修复 |

## 七、评审修复记录

评审结论 APPROVED_WITH_MINOR，4 项 minor 已全部修复并补充测试（69/69 全绿，lint / format:check / typecheck 均通过）：

1. **嵌套 Provider 的 `theme` 模式继承缺口**：`config-provider.vue` 注入的 `theme`（用户选择模式）原先直接回退根状态，跳过上层 Provider 显式配置；已改为 `props.theme ?? parentTheme?.theme.value ?? state.theme.value`，与 `resolvedTheme` 优先级链一致。测试『内层未配置项继承外层 theme/size/locale』补充 `.consumer-theme` 断言。
2. **注入上下文 `dispose` 可误停全局监听**：Provider 注入的 `ThemeState.dispose` 原指向根状态 `dispose`，任一消费者调用会停掉全应用 matchMedia 监听与 DOM 同步；已改为无操作（根状态仅由 Provider 生命周期清理），`ThemeState.dispose` JSDoc 同步标注。新增测试『消费者调用 dispose 不停掉全局监听（注入上下文为无操作）』验证监听数不变且 OS 变化仍生效。
3. **公共类型 `FitColor` / `FitVariant` 缺失**：报告曾列出 `FitColor` 但代码未导出；已在 `theme/src/types.ts` 定义并经包入口导出 `FitColor`（primary/neutral/success/warning/danger/info）与 `FitVariant`（solid/outline/soft/ghost/text），新增 `types.test.ts` 以 `expectTypeOf` 固定四组类型联合。说明：公共类型放在 theme 包是因本任务无权修改 shared 包，供后续组件智能体统一引用。
4. **`useConfig` 无 Provider 行为未文档化**：JSDoc 已标注无 Provider 时 `resolvedTheme` 恒为 `'light'`、不跟随 OS 偏好或全局主题设置，需要主题能力须用 FitConfigProvider 包裹；本报告第二节 API 清单同步。

## 八、交付状态

READY_FOR_REVIEW
