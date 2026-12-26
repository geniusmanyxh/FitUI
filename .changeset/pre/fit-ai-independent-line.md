---
'@geniusmanyxh/fit-ai': major
---

AI 组件包 `@geniusmanyxh/fit-ai` 独立版本线首发（计划 16.2：1.0.0-alpha →
beta → rc → 1.0.0；当前骨架版本号与计划不一致，对齐方案见 R01-report 交 Lead 裁决）。

BREAKING CHANGE: AI 能力不再与基础组件同包演进，改由独立包发布。

- 6 个 FitAi* 组件（FitAiBubble / FitAiBubbleList / FitAiChat / FitAiMarkdown /
  FitAiPrompts / FitAiSender）基于 Vue 3.6 Vapor 全新实现，无 1.x 对照 API。
- 与 Core 隔离：零 `@geniusmanyxh/fit-ui` 运行时依赖；markdown-it 按需、
  shiki 仅异步 chunk（tests/treeshake ai-isolation 场景 A/B 实证）。
- 消费方式：`pnpm add @geniusmanyxh/fit-ai`，按需导入或 FitAiResolver 自动导入；
  主题令牌与 Core 共享 `--fit-*` 深海青设计系统。
