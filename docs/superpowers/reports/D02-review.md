# D02 独立评审报告：FitUI 2.0 独立 Vapor Playground

- 评审对象：worktree `.worktrees/d02`，分支 `fit2/d02-playground`，基线 `beb3c80` → HEAD `d44ae58`（5 提交，17 文件，+774/−47）
- 评审方式：两轮独立评审（第一轮需求符合性、第二轮工程质量）+ 三项测试独立复跑
- 评审依据：`docs/superpowers/tasks/D02.md`、ADR-003、`AGENTS.md`、实施计划（960–1132 行）
- 评审纪律：未修改任何实现代码；本报告为唯一新增文件，单独提交。

## 提交范围核对

| SHA       | 提交                                                          | 核对结果                                       |
| --------- | ------------------------------------------------------------- | ---------------------------------------------- |
| `38eae8d` | feat(playground): 路由/主题/协议与演示索引                    | 源码 + 3 个 e2e spec + smoke，范围与任务卡一致 |
| `3da9169` | fix(playground): 主题按钮 aria-label 含可见文本（WCAG 2.5.3） | a11y 暴露的真实缺陷修复，非降断言              |
| `0652542` | test(playground): 无障碍明暗两态用例                          | 2 例 → 4 例，增强                              |
| `2a15372` | test(visual): 重生成明暗基准 + 像素差异证据                   | 2 例 → 3 例，增强                              |
| `d44ae58` | docs(d02): 交付报告                                           | 仅文档                                         |

改动未触及锁文件、公共配置与 packages 源码，符合冻结约束。

## 第一轮：需求符合性（对照任务卡交付项）

### 交付项 1：路由与演示索引 — PASS

- `v2/apps/playground/src/router.ts`：极简 history 路由，`/` 首页、`/demo/<ID>` 通配（L8–13 `parseRoute`），`popstate` 监听（L17–19），`navigate` 用 `pushState`（L22–25）；链接保留真实 `href` 并 `@click.prevent` 拦截（`app.vue` L96、L108），支持新标签打开。
- `v2/apps/playground/src/demos.ts`：`import.meta.glob` 懒加载扫描 ui/ai 包 examples（L5–8），路径映射 `core/<dir>/<name>`、`ai/<dir>/<name>`（L10、L24–25），按 ID 排序（L27）。
- `v2/apps/playground/src/app.vue`：首页 core/ai 分组展示（L16–19、L103–113），ai 分组空态「暂无示例」（L105），非嵌入模式显示标题与 ThemeToggle（L93–98）。
- 异步加载令牌防陈旧结果（`app.vue` L27、L30、L44、L48、L51），未知 ID 走错误态而非白屏（L36–40、L118）。

### 交付项 2：主题初始化与持久化 — PASS

- `v2/apps/playground/src/theme.ts`：优先级 `?theme=light|dark` > `localStorage(fit-theme)` > light；L13 `persist: !embedded && urlTheme === null` 保证嵌入模式与 URL 主题为会话级覆盖、不回写存储；L17–19 显式覆盖 URL 主题。
- `app.vue` L13–14 provide 根主题状态，页面内 Provider 复用同一份状态。
- `tests/e2e/playground/theme.spec.ts` 4 例覆盖：URL 暗色、缺省 light、独立访问持久化并刷新保持、URL 优先且不回写。复跑 4/4 通过（见复跑记录）。

### 交付项 3：postMessage 协议（ADR-003 §1）— PASS

- `v2/apps/playground/src/protocol.ts`：
  - L11 读 `?parentOrigin=`；L26–27 未声明时不发任何事件，声明时 `window.parent.postMessage(event, parentOrigin)` 使用精确 targetOrigin（非 `*`，正常路径）。
  - L66–78 入站四重校验：`origin === parentOrigin` + `source === window.parent` + `isFitDemoMessage` 结构/版本校验 + `id === currentId`，再限定三种命令类型。
  - `demo:ready` 含高度（L36–47）；`demo:error`（L50–59）；ResizeObserver 观察 `document.body`（L82–95），就绪后上报、同值去重（L83–86）；高度测量用 `body.scrollHeight` 避免视口钳制（L30–33）。
- `main.ts` L8–11：`app.config.errorHandler` → `notifyError` 上报父页面。
- `app.vue` L74–89：`update-props` 合并 overrides 经 `v-bind` 响应式生效（L119）；`update-theme` 调 `themeContext.setTheme`；`reset` 清空 overrides + `resetKey` 强制重挂载（L84–86）恢复初始内部状态。
- `tests/e2e/playground/protocol.spec.ts` 8 例覆盖 ready/props/reset/theme/未声明拒绝/origin 不符拒绝/source·version·id 不符拒绝/resize/错误态。复跑 8/8 通过。

### 交付项 4：测试（e2e / a11y / visual）— PASS（复跑确认）

- e2e：playground 3 spec 共 16 例 + smoke 1 例，复跑 17/17 通过。smoke 由旧「count 按钮」改为「索引 → 演示导航」，与应用现状一致，属合理更新而非降断言。
- a11y：明暗各 2 例（axe 无 serious/critical + WCAG AA 对比度），2 → 4 例增强；复跑 4/4 通过。
- visual：明暗基准 + 第三例像素差异证据，2 → 3 例增强；复跑 3/3 通过，输出 `明暗基准差异像素数: 1296000`。

### 交付项 5：Vapor 纯净与工程纪律 — PASS

- `main.ts` L5 使用 `createVaporApp`；`app.vue` `<script setup lang="ts" vapor>`。
- 全部改动 grep 核查：无 `any`、`@ts-ignore`、`test.skip`、`getCurrentInstance`、`vaporInteropPlugin`、`globalProperties`。
- `FitConfigProvider` 经既有依赖 `@geniusmanyxh/fit-ui` 导入（`app.vue` L3–4），未新增 workspace 依赖声明。

## 第二轮：工程质量

### minor 问题清单（均不阻塞验收）

1. **[minor] parentOrigin 未规范化，`?parentOrigin=*` 可致事件广播**
   - 位置：`v2/apps/playground/src/protocol.ts` L11、L26–27。
   - 证据：`parentOrigin` 直接取查询串原值传入 `postMessage` 的 targetOrigin。构造 `?parentOrigin=*` 时 `sendEvent` 以 `'*'` 广播（载荷仅高度/演示 ID/错误消息，无敏感数据，低危）；传入非法 origin 串（如 `abc`）时 `postMessage` 抛 `SyntaxError`，且 `loadDemo` catch 内 `notifyError` 再抛会形成未处理的 Promise 拒绝（`app.vue` L54）。
   - 违反条款：ADR-003 §1「精确 targetOrigin」的意图（正常路径已满足，恶意/异常输入未防御）。
   - 建议：初始化时 `new URL(raw).origin` 规范化，解析失败置 `null`（等同未声明）。
2. **[minor] 模块级单例监听器无显式清理（观察项，非违规）**
   - 位置：`protocol.ts` L66 message 监听、L95 ResizeObserver；`router.ts` L17 popstate；`theme.ts` themeContext。
   - 说明：均为应用生命周期单例，根应用永不卸载，无泄漏场景。若未来 playground 被嵌入可卸载容器需补清理。仅记录观察。
3. **[minor] 防闪烁脚本未考虑嵌入模式**
   - 位置：`v2/apps/playground/index.html` L7–28。
   - 证据：嵌入且无 `?theme` 时脚本读 `localStorage(fit-theme)`，而 `theme.ts` L13 嵌入模式 `defaultTheme` 为 light，两者可能不一致导致首帧闪烁后跳变。
   - 建议：脚本检测 `parentOrigin` 参数时跳过 localStorage 分支。
4. **[minor] update-theme e2e 断言深度有限**
   - 位置：`tests/e2e/playground/protocol.spec.ts` L96 用例仅断言 `html[data-fit-theme]`；basic 示例子树固定 `theme="light"` 不随命令变色（示例自身写法限制，非协议缺陷）。视觉基准第三例已补足真实渲染差异证据。
5. **[minor] decodeURIComponent 未捕获 URIError**
   - 位置：`v2/apps/playground/src/router.ts` L10。
   - 证据：访问 `/demo/%` 等畸形路径时 `decodeURIComponent` 抛 `URIError`，模块初始化即失败白屏。建议 try/catch 回落 home 或错误态。

### 可接受偏差（与任务卡/ADR 不冲突）

- **相对路径引用内部包源码**（`demos.ts` L5–8、`app.vue` L5、`protocol.ts` L7）：冻结依赖约束下不新增 workspace 依赖声明的务实做法；`FitConfigProvider` 走既有 `@geniusmanyxh/fit-ui` 依赖（exports 指向 src）。
- **URL 主题会话级覆盖不回写**：与任务卡不冲突——独立无 `?theme` 访问的持久化已由 theme.spec 第 3 例验证；`?theme` 本意供视觉基准/iframe 使用（ADR-003 §2）。

### 关键真实性核验

- **dark 基准非复制品**：新基准 `playground-dark.png` sha256 前缀 `027a73bd…` 与 `playground-light.png` `1aac1cac…` 不同；基线 `beb3c80` 的两张 PNG 哈希完全相同（`ecd1f14d…`），实证历史「明暗同图」缺陷已被本次修复。
- **第三例断言非恒真**：`tests/visual/theme-baseline.spec.ts` L28–70 将两张 PNG 解码至 canvas 逐像素比对，`expect(diffPixels).toBeGreaterThan(0)`；尺寸不符返回 −1 也会失败。复跑实测差异像素 1296000（1440×900 全量）。
- **aria-label 修复为真实缺陷修复**：axe `label-content-name-mismatch` 会做 NFKD 归一化并剔除括号内容，最终采用无括号形式「切换主题 当前亮色/暗色」，e2e 子串匹配保持兼容，未削弱任何断言。

### 门禁复核（引用 Lead 已复核结论，未重复执行）

- `pnpm lint`（oxlint）：0 警告 0 错误；`pnpm typecheck`（vue-tsc）：通过；`pnpm --filter @fit-apps/playground build`：1.13s 成功。
- `format:check` 仅 `packages/ai/src/full.ts` 与 `generated/whitelist.ts` 存在基线既有偏差（Lead 已在 `a415a95` 修复），不计入 D02。

## 独立复跑记录

环境：worktree `H:\MyCodeSpace\FitUI\.worktrees\d02`，复跑前 `git status` 干净、5316/5326 无占用。工作目录 `v2/`，均显式指定 `FIT_TEST_PORT=5316 FIT_GALLERY_TEST_PORT=5326`。

| #   | 命令                                                                                                                                                                        | 结果                                                     |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| a1  | `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 tests/e2e/playground tests/e2e/smoke.spec.ts` | **17 passed (24.4s)**（16 playground + 1 smoke）         |
| a2  | `pnpm test:visual`（验证模式，未加 `--update-snapshots`）                                                                                                                   | **3 passed (22.5s)**，输出 `明暗基准差异像素数: 1296000` |
| a3  | `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/playground.spec.ts`               | **4 passed (22.2s)**（明暗各 axe + 对比度）              |

复跑后核查：5316/5326 无 LISTENING（仅客户端 TIME_WAIT 残留，属正常）；`git status --porcelain` 为空——本次复跑运行器未误改 `packages/ai` 生成产物，无需恢复。

## 总结论

**ACCEPTED（验收通过）**

- 第一轮需求符合性：任务卡交付项 1–5 全部 PASS，交付项 4 经独立复跑确认（17/17 + 3/3 + 4/4 全绿）。
- 第二轮工程质量：5 项 minor 问题（含 1 项观察项），无 major/blocker；偏差均有合理依据且与冻结约束、ADR-003 一致。
- 建议后续任务顺手处理 minor 1（parentOrigin 规范化）与 minor 5（URIError 防御），其余可择机。
