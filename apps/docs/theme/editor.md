# 主题编辑器

在线调整 FitUI 设计令牌：品牌主色（含状态色派生）、Light / Dark、控件尺寸（28 / 36 / 44）与圆角。
调整实时生成 CSS 变量集，经冻结协议（ADR-003）下发到下方五个组件演示预览；可复制变量片段或导出完整主题 CSS 文件。

<ThemeEditor/>

## 使用说明

- **品牌主色**：取色器或预设色；hover / active / on-primary 由 `derivePrimaryPalette` 按当前明暗自动派生。保持默认色时不覆盖品牌变量，预览跟随明暗语义默认。
- **主题模式**：Light / Dark 经 `demo:update-theme` 同步全部演示；站点顶栏明暗切换也会同步到编辑器。
- **控件尺寸**：编辑器将所选档位高度写入 `--fit-control-height-md`（28 / 36 / 44）；演示中未显式指定 size 的实例默认 md 档，md 档实例（含显式 `size="md"`）随调整变化，显式指定 sm / lg 的实例（如 Input 演示的小 / 大尺寸）不受尺寸调整影响。
- **基础圆角**：联动派生 `--fit-radius-sm / md / card / dialog`（r-2 / r / r+4 / r+6，r 钳制 0–16）。
- **重置主题**：恢复默认变量并重置演示内部状态。
- **复制 / 导出**：复制完整 CSS 变量片段到剪贴板（失败时按钮短暂提示）；导出文件名含主题模式（`fit-theme-light.css` / `fit-theme-dark.css`）。
- **状态预览**：编辑器内置状态预览条，与 [组件状态矩阵](/theme/states) 共享同一份状态定义（`packages/theme/src/state-matrix.ts`），随品牌色、明暗与圆角变量实时联动。

## 已知边界

- 冻结协议 `demo:update-theme` 载荷仅 `{ theme: 'light' | 'dark' }`，变量集经 `demo:update-props` 的 `style` 下发（attrs fallthrough 到演示根元素），未新造协议事件。
- 圆角 / 高度变量的作用域为演示根元素；Dialog 等 Teleport 浮层脱离该子树，仅通过 `primaryColor` prop 继承品牌四变量。
