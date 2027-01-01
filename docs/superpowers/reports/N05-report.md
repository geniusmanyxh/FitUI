# N05 交付报告 — 发布文档与测试稳定性专项（P0）

## 一、任务信息

- **任务编号**：N05（M1 RC.2 质量提升，P0）
- **分支**：`fit2/n05-stability-docs`；**worktree**：`H:\MyCodeSpace\FitUI\.worktrees\n05`
- **基准 SHA**：`a93472c`（派发时分支 tip）
- **受验代码 SHA**：见「十一、Git 提交记录」（本报告随最后一个提交落盘）
- **端口组**：Agent B 组（ADR-013 §2.4 批次 02）：`FIT_PLAYGROUND_PORT=5520`、`FIT_DOCS_PORT=5521`、`FIT_TEST_PORT=5522`、`FIT_GALLERY_TEST_PORT=5523`、`FIT_ADMIN_TEST_PORT=5524`、`FIT_AI_WORKSPACE_TEST_PORT=5525`、`FIT_MIGRATION_TEST_PORT=5526`、`FIT_DOCS_PREVIEW_PORT=5527`、`FIT_AI_MOCK_PORT=5528`
- **执行环境**：Windows 11 / Node v24.12.0 / pnpm 10.27.0 / Playwright 1.66.1
- **承接说明（上一执行线程半成品）**：上一线程因输出超限中断，遗留两项已完成且方向经 Lead 核对的半成品，本线程直接承接保留：
  1. `tests/e2e/fixtures/avatar-missing-404.ts`（新夹具：`AVATAR_MISSING_PATH=/fit-avatar-missing.png`、`AVATAR_MISSING_PATTERN`、`fulfillAvatarMissing404` 同源 404 响应，含路径与示例字面量保持一致的契约注释）；
  2. `tests/accessibility/components/q04-core.spec.ts`（avatar/fallback 用例新增同源 `page.route` 注册与同源 origin 断言，未加等待、未改超时）。
  本线程完成剩余工作：示例源切换、红→绿与 5 轮稳定性、回归、发布文档、tarball 实测、报告与提交。

## 二、原始需求与复现步骤

1. **Avatar 不稳定测试治理**：`q04-core` `avatar/fallback` 明 / 暗 2 例依赖外部 URL
   `https://invalid.example.com/broken.png`，本机网络下 5s 内不 404 回退导致超时（beta2/R07/rc1
   验收连续记录为既有环境失败，全量 a11y 恒为 N passed / 2 failed）。
   复现：跑 `--grep "avatar/fallback"` 即见 2 failed，失败点 `q04-core.spec.ts:67`
   `expect(main.locator('img')).toHaveCount(0)` 5s 超时。
2. **发布文档一致性**：根 README 仍标 **alpha** 预发布阶段且快速开始给出 `pnpm add`（暗示 npm
   可装）；安装 / 快速开始 / FAQ / 更新日志版本口径不一致；无 tarball 安装说明；Vapor / 普通 Vue
   宿主 / SSR 验证边界未在安装文档中给出来源；文档中残留内部任务编号（C12/C14/B01–B06/A04–A09/
   R07F/R03/R04/R07/R01/Q01/Beta.x 等）与内部计划引用（计划 16.2、方案 §7.x）。
3. **安装说明实测**：tarball 安装须在完全独立临时目录实测成功并留存命令与退出码。

## 三、根因分析或设计依据

- **不稳定根源**：示例 `packages/ui/src/avatar/examples/fallback.vue` 的 `src` 使用外部 URL
  `https://invalid.example.com/broken.png`，回退时序取决于外部 DNS / 连接失败快慢（C13 实测
  Chromium 约 10.2s 才 `ERR_CONNECTION_CLOSED`，远超 5s 断言窗口），属环境依赖的非确定性。
- **修复设计**：示例改用同源确定性失败资源 `/fit-avatar-missing.png`（与夹具
  `AVATAR_MISSING_PATH` 一致）；Playwright 侧经 `page.route` 同源 `route.fulfill` 404，不发起
  真实网络请求。未注册夹具时 dev 服务器对该不存在路径同样返回 404，示例行为不变。重试按钮保留
  query 追加（`?t=${Date.now()}`）绕过图片缓存，重试行为契约不变（组件 watch `src` 重置错误态）。
- **不改面**：Avatar 组件本体（`avatar.vue`）、行为契约与公开 API 零改动（`check:api-freeze`
  差异 0）；不新增等待、不延长超时、不改既有断言（`toHaveCount(0)` 等待断言保持原样）。
- **发布文档口径**：统一为「本地候选 Core `2.0.0-rc.1` / AI `1.0.0-rc.1`，尚未发布 npm」，
  安装方式统一为 tarball 本地安装；已验证边界引用 `docs/superpowers/reports/rc1-acceptance.md`
  与 `docs/superpowers/reports/RC-compatibility-matrix.md`。

## 四、实际修改文件

| 文件 | 说明 |
| --- | --- |
| `packages/ui/src/avatar/examples/fallback.vue` | `src` / `retry` 改为 `/fit-avatar-missing.png`（query 追加重试保留），注释说明夹具契约 |
| `tests/e2e/fixtures/avatar-missing-404.ts` | 新增夹具（上一线程遗留，承接保留）：路径常量 + 同源 404 fulfill |
| `tests/accessibility/components/q04-core.spec.ts` | avatar/fallback 两例注册同源 route + 同源 origin 断言（上一线程遗留，承接保留） |
| `packages/ui/src/generated/examples.json` | **派生产物**：构建再生（avatar/fallback 条目随示例更新；见风险节） |
| `README.md` | 版本说明 alpha → RC 本地候选；快速开始改为 tarball 全流程；补已验证消费边界 |
| `apps/docs/guide/installation.md` | 新增「版本与分发状态」「tarball 本地安装（当前唯一方式）」章节与已验证边界 |
| `apps/docs/guide/quick-start.md` | 安装步骤改为 tarball 全流程并链至安装页 |
| `apps/docs/guide/faq.md` | 安装 Q&A 改 tarball 口径；版本线 Q&A 补 tarball 安装入口；清理 C12/C14/Beta.2 内部编号 |
| `apps/docs/changelog/index.md` | 清理内部任务编号 / 计划引用 / 仓库内报告路径（BC-01~62 公开迁移编号保留）；a11y 既有 2 项环境失败标注「已在后续候选修复」 |
| `apps/docs/guide/known-limitations.md` | **卡外文件（Lead 指示覆盖）**：avatar/fallback 已知限制条目改「已修复」口径（见风险节） |
| `gate-logs/n05-*.log`（7 个）+ `gate-logs/n05.sha` | 本任务门禁证据归档（`git add -f`） |
| `docs/superpowers/reports/N05-report.md` | 本报告 |

## 五、API 与兼容影响

- 公开 API：**零变更**。`pnpm check:api-freeze` 差异 0 条（ui 55 组件 / 179 类型 / 89 子路径 /
  80 公开值；ai 15 / 37 / 35 / 19）。
- 组件行为：Avatar 加载失败回退链（error 事件、图标 / 文本回退、重试）契约不变；示例展示的资源
  由外部 URL 换为同源路径，对真实用户可见行为仅是「示例里两张头像总显示回退态」这一既定语义，
  且失败时序确定性提升。
- 文档口径：README / 安装 / 快速开始 / FAQ / 更新日志统一为本地候选 + tarball 安装；
  BC-01~62 公开迁移编号保留，其余内部任务编号从面向使用者的文档中清理。

## 六、失败与通过测试证据（命令 + 结果 + 退出码）

所有命令在 worktree 根执行；端口组 B 环境变量按会话导出。日志归档于 `gate-logs/n05-*.log`。

1. **修复前 RED**：`pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium --workers=1 tests/accessibility/components/q04-core.spec.ts --grep "avatar/fallback" --reporter=line`
   → **2 failed**（avatar/fallback light / dark，失败点 `q04-core.spec.ts:67` img 未归零）。
2. **修复后 GREEN**：同命令 → **2 passed (14.2s)**，exit 0；`serious/critical=0`。
3. **连续 5 轮稳定性**：同命令重复 5 轮，每轮独立起 webServer：
   `2 passed (13.8s)` / `2 passed (11.9s)` / `2 passed (13.0s)` / `2 passed (13.1s)` /
   `2 passed (13.4s)`，5 轮退出码全 0。合计修复后 6 轮全绿。
4. **Avatar 单测**：`pnpm exec vitest run --maxWorkers=2 packages/ui/src/avatar/` →
   **15 passed (15)**，exit 0。
5. **Avatar e2e 回归**：`... --project=chromium-desktop-1440 --workers=1 tests/e2e/components/c02.spec.ts --grep "Avatar"`
   → **1 passed (15.2s)**，exit 0（c02 画廊 404 用例用同源 `/c02-broken-avatar.png`，与本次改动无关）。
6. **Avatar visual 回归**：`... --project=visual-chromium --workers=1 tests/visual/components/c02.spec.ts`
   → **2 passed (15.6s)**，exit 0；`git status --short -- tests/visual/__snapshots__/` 为空
   （**视觉基准零改动**）。
7. **全量 a11y**：`... --project=a11y-chromium --workers=1 --reporter=line` →
   **521 passed / 0 failed (6.9m)**，exit 0（基线 518 passed / 2 failed → 既有 2 项环境失败归零；
   总数 520 → 521 的 +1 为本分支此前已合并任务新增用例，非本任务引入）。
8. **静态门禁**：`pnpm lint`（0 warnings / 0 errors，exit 0）、`pnpm format:check`（exit 0）、
   `pnpm typecheck`（exit 0）、`git diff --check`（clean）。
9. **`pnpm test:package`**（docs md 改动必跑）：**12 文件 / 107 测试 passed**，exit 0（145s）。
10. **公开 API 冻结**：`pnpm check:api-freeze` → 差异 **0 条**，exit 0。

## 七、浏览器与视觉证据

- 真实浏览器（Chromium 1440×900）：q04 avatar/fallback 明暗 2 例 6 轮全绿；c02 Avatar 回退链
  e2e 通过；c02 明暗视觉基准 2/2 且 PNG 基准零改动；全量 a11y 521/0。
- Firefox / WebKit：本次未跑（不涉及 Avatar 组件本体与浏览器差异路径；既有 12 项目基线不受
  示例资源改动影响——示例仅出现在 playground / 文档 DemoFrame，q04 与 c02 均为 Chromium 项目）。
- 截图：无新增视觉基准，无截图变更（零改动即证据）。

## 八、性能与体积变化

- tarball 体积：`geniusmanyxh-fit-ui-2.0.0-rc.1.tgz` 244,817 B（rc1 验收值）→ **245,020 B**
  （+203 B，示例 src 字面量与注释增长所致）；`fit-ai` 69,073 B 不变。
- 无性能基准改动、无新增基准场景（本任务未触碰性能相关代码与配置）。

## 九、安装说明实测（tarball 全流程，独立临时目录）

独立目录：`H:\tmp\fitui-n05-install-test`（工作区外，用后清理）。全部命令与退出码：

| 步骤 | 命令 | 退出码 | 关键输出 |
| --- | --- | ---: | --- |
| 0 | `pnpm build`（仓库内构建 ui + ai） | 0 | ui 41 组件入口 / ai 14 组件构建完成 |
| 1 | `pnpm --filter @geniusmanyxh/fit-ui pack --pack-destination H:/tmp/fitui-n05-tarballs` | 0 | 产出 245,020 B tgz |
| 2 | `pnpm --filter @geniusmanyxh/fit-ai pack --pack-destination H:/tmp/fitui-n05-tarballs` | 0 | 产出 69,073 B tgz |
| 3 | `pnpm add vue@^3.6.0-rc.20` | 0 | `+ vue 3.6.0-rc.21` |
| 4 | `pnpm add H:/tmp/fitui-n05-tarballs/geniusmanyxh-fit-ui-2.0.0-rc.1.tgz` | 0 | `+ @geniusmanyxh/fit-ui 2.0.0-rc.1` |
| 5 | `pnpm add H:/tmp/fitui-n05-tarballs/geniusmanyxh-fit-ai-1.0.0-rc.1.tgz` | 0 | `+ @geniusmanyxh/fit-ai 1.0.0-rc.1` |
| 6 | `pnpm add -D vite@^8.4.5 @vitejs/plugin-vue@^6.1.2` | 0 | `+ vite 8.4.6`、`+ @vitejs/plugin-vue 6.1.2` |
| 7 | `pnpm exec vite build` | 0 | 23 modules；`dist/assets/index-yFQVKYJh.css 16.07 kB`（含 `fit-button` / `fit-ai` 样式）；`index-H_ObagFQ.js 54.21 kB` |

最小消费应用：`App.vue`（`<script setup lang="ts" vapor>` + `FitButton` + `FitAiWelcome`）、
`main.ts`（`createVaporApp`）、`vite.config.ts`（`@vitejs/plugin-vue`）、ESM `package.json`。
证据日志：`gate-logs/n05-tarball-install.log`。临时目录与 tarball 目录已清理。

## 十、未解决风险与说明

1. **`packages/ui/src/generated/examples.json` 携带一处既有漂移追平**：该文件为 Lead 管理的生成
   产物，但其内容直接派生自本卡范围内的示例源码。构建再生时除本任务的 `core/avatar/fallback`
   条目外，还追平了 `core/table/advanced` 条目（`import { shallowRef }` →
   `import { onUnmounted, shallowRef }`）——该差异源于已合并提交 `a0139aa` 更新了示例源码但未再生
   快照，属基线内既有漂移，非本任务引入。保留追平以保证「构建后 tracked 文件零变化」不变量
   （test:package 再生后 `git status` 与改动集一致已验证）；若 Lead 认为该条应另行处理，可单独
   revert 该 hunk，不影响本任务其余内容。
2. **`apps/docs/guide/known-limitations.md` 在卡外**：Lead 派发指示「docs 若提及一并修正口径为
   本地夹具」，故将 avatar/fallback 已知限制条目改为「已修复」口径。该文件不在任务卡
   allowed_paths，评审如认定应回收可整体还原该文件。
3. **全量 e2e（12 项目）与 visual 全量未在本任务重跑**：改动面为 avatar 示例 + 文档，已覆盖
   avatar 定向单测 / e2e / visual / 全量 a11y；全量回归由 N06 集成验收承担。
4. **文档站构建（`pnpm docs:build`）未在本任务执行**：`pnpm test:package` 已覆盖示例源转换与
   包审计；docs 站构建与死链检查按分工由 Lead / N06 复验。文档内新增链接均为仓库内既有页面锚点。
5. **tarball 实测解析 vue 3.6.0-rc.21**：`^3.6.0-rc.20` 语义在 registry 解析到 rc.21（上游已
   发新 rc），与 peer 范围一致；冻结口径描述不变。

## 十一、Git 提交记录

1. `fix(n05): 修复 Avatar fallback 不稳定测试并以同源 404 夹具替换外部 URL` ——
   示例、夹具、q04 spec、examples.json 再生、avatar 相关证据日志（a11y 全量日志一并归档）。
2. `docs(n05): 统一 README/安装/快速开始/FAQ/更新日志为本地候选版本口径并补 tarball 安装实测` ——
   5 个文档文件 + tarball/静态门禁/test:package 证据日志 + 幂等哈希清单。
3. `docs(report): 新增 N05 交付报告` —— 本报告。

（实际 SHA 以 git log 为准，见分支 tip。）

## 十二、最终状态

**READY_FOR_REVIEW**。任务卡四项验收全部满足：不稳定测试治理（红→绿 + 5 轮 + 回归全绿、
基准零改动、API 零变更）；发布文档一致性（版本口径统一、tarball 步骤、已验证边界、内部编号
清理）；安装说明独立实测（全链 exit 0）；`pnpm test:package` 全绿、lint / format / typecheck
全绿、`check:api-freeze` 零差异。等待 Lead 双轮评审。
