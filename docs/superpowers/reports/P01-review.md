# P01 构建系统 — 评审结论

评审方式：独立评审智能体两轮（需求符合性 + 工程质量），Lead 复核 diff 与复跑验证。
分支：fit2/p01-build · 最终 SHA：19cb7d9 · 结论：**ACCEPTED（修复后）**

## 第一轮（需求符合性 / 架构一致性）

- 符合：多入口库构建、CSS 确定性分割（theme 单模块去重）、生成器契约、Resolver、
  自研 Vapor 自动导入插件（enforce:pre SFC 源码级）、tarball 消费验证、体积预算断言。
- major-1：sideEffects 白名单缺 `./src/full.ts`，源码消费 full 入口样式被摇掉。
- major-2：dist 产物泄漏构建机绝对路径（`__file`），根因 vitest 环境 NODE_ENV=test
  使 plugin-vue 走 dev 分支。

## 第二轮（工程质量 / 测试 / 性能）

- minor：scriptHasBinding 对 type-only 绑定/解构/普通 script 块识别不全；
  vapor 属性匹配过宽；生成器前缀与导出冲突校验、spawnSync .error 检查、dev 模式证据缺失。

## 修复与复验

- 两项 major 与全部 minor 已修复并提交；构建期固定 NODE_ENV=production（finally 恢复）。
- 复跑：package + treeshake 56/56 全绿（含新增 15 条回归断言）。
- Lead 集成复跑：test:package 48/48、test:treeshake 8/8（集成环境）。
- 集成期 Lead 追加修正（见 ADR-002 第 5 节）：bin 默认根路径、空包模块语义、
  发布包构建 devDeps、ui/ai 样式源与 tsconfig.build.json 补齐。
