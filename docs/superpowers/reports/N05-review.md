# N05 Lead 评审记录

- 评审人：FitUI Captain（Lead 集成负责人）
- 日期：2027-01-01
- 受验代码：`fit2/n05-stability-docs` tip `c1ef5d9`（基准 `a93472c`，3 提交；承接 FITU-7 首次执行的半成品）
- 执行说明：首次执行线程（FITU-7）因模型输出超限失败归档，重启线程（FITU-8）在 Lead 已核实的根因与有界执行纪律下完成；半成品（404 夹具 + q04 spec 同源断言）承接保留。

## 第一轮：需求符合性（方案 15.1）——通过

- Avatar 稳定治理：示例 src 由外部 URL `invalid.example.com` 改为同源确定性资源 `/fit-avatar-missing.png`（重试保留 query 追加）；Playwright `route.fulfill` 404 夹具同源断言；未加等待、未改超时值；明暗两例连续 5 轮全绿（分支证据 gate-logs/n05-*）。
- 全量 a11y 521 passed / 0 failed：RC.1 基线 518+2 环境失败归零（方案 1.2 目标「0 失败」达成）。
- 发布文档：README alpha→RC 本地候选口径（Core 2.0.0-rc.1 / AI 1.0.0-rc.1，未发布 npm）；README/安装/快速开始/FAQ/更新日志统一 tarball 安装步骤；Vapor/普通 Vue 宿主/SSR 已验证边界引用 rc1-acceptance 与兼容矩阵；内部任务编号清理。
- tarball 安装实测：独立临时目录 7 步全 exit 0（双包 pack → 安装 → vite build 23 modules），临时目录已清理。

## 第二轮：工程质量（方案 15.2）——通过

- Avatar 行为契约与公开 API 不变（check:api-freeze 差异 0）；c02 e2e/visual 回归通过且 PNG 基准零改动。
- Lead 独立复跑：`.worktrees/n05` avatar 单测 15/15 + q04-core avatar/fallback 2 passed（明暗）+ api-freeze 0；合并后 `.worktrees/integration` avatar 单测 15/15 + `pnpm test:package` 12 文件 107 例全过。

## 卡外/生成产物改动裁决（Lead）

1. `packages/ui/src/generated/examples.json`（Lead 管理的生成产物）：`core/avatar/fallback` 条目为本任务示例再生成的正确同步；`core/table/advanced` 条目为追平 N01（a0139aa）示例源码变更未再生成的既有漂移，恢复「构建后 tracked 零变化」不变量——**批准保留**。
2. `apps/docs/guide/known-limitations.md`（卡外文件）：avatar/fallback 条目由「既有环境失败」改为「已修复」口径，与本任务事实一致，且符合派发指示「docs 若提及一并修正口径」——**批准保留**。

## 合并与验收

- 串行 `--no-ff` 合并：merge commit `eb0398b`（fit2/n00-integration；首次提交信息超 100 字符被 commitlint 拒绝，缩短后通过）。
- TASKS.md 状态更新：N05 → ACCEPTED。
- 遗留（不阻塞，归 N06）：Firefox/WebKit 12 项目与 docs:build 未在本任务重跑，由 N06 全量验收承担。
