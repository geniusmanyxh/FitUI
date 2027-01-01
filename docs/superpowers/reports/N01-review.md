# N01 Lead 评审记录

- 评审人：FitUI Captain（Lead 集成负责人）
- 日期：2027-01-01
- 受验代码：`fit2/n01-table-loading` tip `510c878`（基准 `a52e956`，4 提交）

## 第一轮：需求符合性（方案 15.1）——通过

- 四态状态契约逐条核对 diff 与测试映射：loading×空数据仅加载态（空态行 `!loading` 互斥 + 无内容占位行）、loading×非空保留数据刷新态、空态与正常态既有路径不变。
- 六条必测行为全部有单测/e2e 映射：慢请求无空态文案（虚拟时钟 3s e2e）、重置按钮不进 Tab 序列（连续 8 次 Tab e2e）、零条显示 empty 插槽、刷新保持行与选中、loading 切换无重复事件、`aria-busy` 保留（专用单测）。
- allowed_paths 合规：6 个文件全部在卡内（table.vue / style/index.css / 新增单测 / examples/advanced.vue / c09.spec.ts / 报告），gate-logs 按 Lead 制度归档。
- 公开 API 零变化；未删改任何既有测试；视觉基准零更新（受影响集合为空，理由成立）。

## 第二轮：工程质量（方案 15.2）——通过

- 修复最小化：一处渲染条件 + 一个占位行；样式仅 spacing token，无硬编码颜色。
- Vapor 合规：示例 `<script setup lang="ts" vapor>`，计时器 `onUnmounted` 清理，无 VDOM 互操作。
- Lead 独立复跑：
  - `.worktrees/n01`：`pnpm exec vitest run --maxWorkers=2 packages/ui/src/table/` → 8 文件 157 passed（退出码 0）。
  - 合并后 `.worktrees/integration`：同命令 → 157 passed；`pnpm check:api-freeze` → 差异 0 条。

## 合并与验收

- 串行 `--no-ff` 合并：merge commit `d089da5`（fit2/n00-integration）。
- TASKS.md 状态更新：N01 → ACCEPTED（提交 `28be727`）。
- 备注：加载占位行 96px 高度为 spacing token 取值，密度自适应属 V02 范围；commitlint `subject-case` 拒绝大写开头 subject（N01…），后续提交 subject 以中文小写开头，已记入 Lead 经验。
