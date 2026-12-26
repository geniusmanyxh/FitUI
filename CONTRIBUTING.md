# 贡献指南（FitUI 2.0）

感谢你对 FitUI 的关注！2.0 为纯 Vue Vapor 架构重构版，贡献流程与 1.x 有显著差异。

## 快速开始

1. Fork 并 clone 本仓库。
2. 从 `fit2/integration` 创建功能分支：`git checkout -b feat/my-feature fit2/integration`。
3. 仓库根执行 `pnpm install`（Node 24+ / pnpm 10.27.0，preinstall 强制 pnpm）。
4. 开发：`pnpm dev`（Playground）/ `pnpm docs:dev`（文档站）。
5. 提交前验证：`pnpm lint && pnpm format:check && pnpm typecheck` 及相关单测；
   完整门禁用 `pnpm verify`。
6. 提交遵循 Conventional Commits + 中文描述：`<type>(<scope>): <中文描述>`，
   标题 ≤100 字符（commitlint 强制）。
7. 推送并创建 Pull Request。

## 开发规范（强制）

- **纯 Vapor**：发布组件一律 `<script setup lang="ts" vapor>`，应用一律
  `createVaporApp`；禁 Options API / `h()` / VNode / JSX / `getCurrentInstance`。
- **编码**：TypeScript strict；文件读写显式 UTF-8；LF、两空格、单引号、无分号
  （oxfmt 强制）；公开 API 中文 JSDoc。
- **命名**：组件 `Fit*` / `FitAi*`；目录与 .vue 文件 kebab-case；CSS 类 `.fit-`
  BEM + `is-*` 状态类；CSS 变量 `--fit-`；样式只引用设计令牌，禁硬编码颜色。
- **组件结构**：index.ts / *.vue / types.ts / component.meta.ts / style/ /
  `__tests__` / examples；全局入口与导航由生成器统一生成，禁手改。
- **TDD**：先写失败测试再实现；禁删测试 / 跳过 / 降覆盖率换取通过。
  覆盖率 Statements/Lines/Functions ≥90%、Branches ≥85%。
- **真实浏览器验证**：UI 组件必须经 Playwright 多浏览器矩阵验证，
  编译成功不等于完成。

完整规范见 [AGENTS.md](./AGENTS.md) 与
`docs/FitUI 2.0 全面重构与多智能体协同开发计划.md`；
架构决策见 `docs/superpowers/decisions/`。

## 报告 Bug / 功能建议

提交 Issue 时请包含：问题描述、复现步骤、期望与实际行为、环境信息
（浏览器 / 操作系统 / Vue 版本）、最小可复现示例。功能建议请说明使用场景、
建议方案、替代方案与期望 API 设计。

## PR 检查清单

- [ ] 遵循 Vapor 与编码规范
- [ ] 已添加必要测试且全部通过
- [ ] lint / format / typecheck 通过
- [ ] 更新了相关文档与示例
- [ ] Commit 信息符合 Conventional Commits 中文规范
- [ ] 已在本地真实浏览器验证改动

## 联系方式

- GitHub Issues: <https://github.com/geniusmanyxh/FitUI/issues>
- Pull Request: <https://github.com/geniusmanyxh/FitUI/pulls>
