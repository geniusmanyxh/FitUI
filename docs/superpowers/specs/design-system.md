# 设计系统规范（spec）— 深海青视觉体系

权威依据：计划第五章（行 442-612）。本文件为 P02 与全体组件工程师的取值基准；
阶段 2 样板（FitButton/FitIcon/FitDivider/FitConfigProvider）验收后冻结，其他智能体不得自创视觉规范。

## 1. 设计方向

深海青、克制留白、精细边框、低饱和背景、轻量阴影。主色集中用于关键操作/选中/焦点；
层级靠间距、边框、背景；图标统一线宽；禁大面积渐变、过度发光、装饰性动画。

## 2. 品牌色板（Primitive）

Teal 50 `#F0FDFA` · 100 `#CCFBF1` · 200 `#99F6E4` · 300 `#5EEAD4` · 400 `#2DD4BF` ·
500 `#14B8A6` · 600 `#0D9488` · 700 `#0F766E` · 800 `#115E59` · 900 `#134E4A` · 950 `#042F2E`

## 3. 明暗语义色（Semantic）

| 语义 | Light | Dark |
|---|---|---|
| Primary | #0F766E | #2DD4BF |
| Primary Hover | #115E59 | #5EEAD4 |
| Primary Active | #134E4A | #14B8A6 |
| On Primary | #FFFFFF | #102421 |
| Page | #F8FAFA | #101416 |
| Surface | #FFFFFF | #191E21 |
| Elevated | #FFFFFF | #22292D |
| Text Primary | #182322 | #E8EFEE |
| Text Secondary | #526563 | #A1B1AF |
| Border | #DFE7E6 | #343E40 |
| Control Border | #647B79 | #657D7B |
| Success | #15803D | #4ADE80 |
| Warning | #B45309 | #FBBF24 |
| Danger | #B91C1C | #F87171 |
| Info | #0369A1 | #7DD3FC |

暗色主题独立定义背景/前景/交互态，禁止简单反转。已知对比度：浅主按钮白字 5.47:1、
深主按钮深字 8.70:1；其余组合过自动化对比测试（正文 ≥4.5:1、大字/控件边界 ≥3:1）。

## 4. 尺寸/排版/动效

间距基数 4px，序列 4/8/12/16/20/24/32/40/48。控件 sm 28 / md 36（默认）/ lg 44px。
正文 14/22、辅助 12/18、组件标题 16/24、页面标题 28/36。圆角 sm 4 / md 6 / 卡片 10 / 弹窗 12。
边框 1px；焦点轮廓 2px 外偏移 2px。图标 14/16/20/24px。动效 快 120ms / 默认 180ms / 浮层 240ms，
支持 prefers-reduced-motion。系统字体栈（覆盖 Windows/macOS/中文），代码用系统等宽。

## 5. 三级 Tokens

Primitive（色板/字体/尺寸/间距）→ Semantic（品牌/文字/背景/边框/状态）→ Component
（--fit-button-bg 等）。命名 `--fit-<层>-<名>`，kebab-case。组件变量在组件选择器或
属性使用处解析，保证局部主题覆盖传递。组件 CSS 禁止硬编码色值，只引用 tokens。

## 6. 主题 API（P02 交付）

- `<FitConfigProvider theme="light|dark|system" size="md" primary-color="#0F766E" locale="zh-CN">`
- `useTheme()` → `{ theme, resolvedTheme, isDark, setTheme, toggleTheme }`
- 必须：System 跟随 OS（matchMedia 监听+清理）、持久化用户选择、嵌套 Provider 局部覆盖、
  Teleport 浮层继承所属主题、首屏防闪烁（预置脚本/属性）、自定义品牌色、
  prefers-reduced-motion、多应用实例状态隔离。
- 优先级：局部显式配置 > 上层 Provider > 全局用户设置 > OS 偏好。
- 主题作用机制：根/容器 data 属性（如 `data-fit-theme="dark"`）+ CSS 变量切换，
  具体属性名由 P02 定义并写入交付报告，全体组件遵循。

## 7. 样板验收（阶段 2 门槛）

FitButton/FitIcon/FitDivider/FitConfigProvider 提供明暗两套视图及
默认/Hover/Active/Focus/Disabled/Loading 状态，视觉快照独立评审后冻结为组件开发参考。
