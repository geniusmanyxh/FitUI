# P01 交付报告：FitUI 2.0 构建系统

- 状态：**READY_FOR_REVIEW**
- 分支：`fit2/p01-build`（worktree `.worktrees/p01`）
- 基准 SHA：`303c9a4aea1ea4c5fec0a3a5f50c821203b22828`
- 最终 SHA：本报告所在提交（`fit2/p01-build` HEAD，见文末提交列表）
- 改动范围：56 个代码/夹具/测试文件 + 本报告，全部位于任务卡 allowed_paths；未触碰 `v2/package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`v2/vitest.config.ts`、公共 tsconfig、`packages/ui|ai/src`。

## 1. 交付内容

### 1.1 生成器 `@fit-internal/generators`

- `defineComponentMeta` / `FitComponentMeta` 契约（组件目录内 `component.meta.ts` 声明）：

```ts
interface FitComponentMeta {
  name: string // PascalCase：基础 Fit*，AI FitAi*
  dir: string // kebab-case，须与所在目录一致
  category: 'basic' | 'form' | 'data' | 'nav' | 'feedback'
  description: string
  exports: string[] // 组件入口全部命名导出（含子组件）
  docs: string // 文档路由路径
  examples: string[]
  status?: 'stable' | 'beta' | 'experimental' | 'deprecated'
}
```

- `generatePackage({ root, kind })` 扫描组件目录，生成（均带"禁止手改"头注释）：
  - `src/generated/manifest.json`、`docs-nav.json`、`whitelist.ts`（自动导入白名单）
  - `src/index.ts`（根入口纯 JS 再导出）、`src/full.ts`（全量入口，`app.use` 注册全部组件并 `import './style'`）
  - `src/resolver/index.ts`（`FitUIResolver()`：组件名 → 子路径映射，未知名称返回 null）
  - `src/vite/index.ts`（Vapor 自动导入插件入口）、`src/style.ts`、`src/theme.ts`
- 自研 Vapor 自动导入插件模板 `src/templates/vapor-plugin.ts`：`enforce: 'pre'` 的 SFC 源码级注入（script setup 注入 import + 模板标签解析），替代 unplugin-vue-components（其对 Vapor codegen 不兼容，ADR-001 第 8 条失败基线已转绿）。
- JSON 输出对齐 oxfmt（短字符串数组折叠单行，printWidth=100）。

### 1.2 构建管线 `@fit-internal/build`

- `buildPackage({ root })`：Vite 8（rolldown）lib 多入口构建（external vue）→ 构建后处理用 `preprocessCSS` 确定性生成 CSS 产物 → `vue-tsc -p tsconfig.build.json` 声明产物 → exports 同步（dev 指向 src、`publishConfig.exports` 指向 dist）+ `validateExports` 校验。
- CSS 拆分与去重（关键设计）：
  - 组件入口 JS 头部注入 `import '../theme.css'` + `import './style.css'`；theme 作为共享 CSS 模块被 Vite 去重，全部产物中主题仅出现一次。
  - 每组件 `dist/<dir>/style.css` 仅含自身样式；`dist/style.css` 为汇总（含 theme 一次）；`dist/full.js` 头部注入 `import './style.css'` 保持 full 全量语义。
  - `sideEffects` 白名单：`**/*.css` + 组件入口 JS/TS + full/style/theme 入口。rolldown 会摇掉纯模块的副作用 import，入口必须列入白名单才能保住按需 CSS 关联。
  - 根入口保持纯 JS 再导出（直连共享 chunk）：未用组件可被完整摇掉；按需 CSS 走子路径入口 / 自动导入 / resolver 路径（见风险 5.3）。

### 1.3 CLI

- `node internal/generators/bin/generate.mjs <ui|ai> [--root <dir>]`
- `node internal/build/bin/build.mjs <ui|ai> [--root <dir>]`（先 generate 再 build；`--root` 供夹具包验证）
- 均在 `v2/` 内执行；Node 24 原生 TS 支持，无编译步骤、零新增外部依赖。

## 2. Lead 接线清单（根 scripts，本任务禁改 v2/package.json）

| script           | 命令                                                                 |
| ---------------- | -------------------------------------------------------------------- |
| `build:ui`       | `node internal/build/bin/build.mjs ui`                               |
| `build:ai`       | `node internal/build/bin/build.mjs ai`                               |
| `test:package`   | `vitest run --config tests/package/vitest.config.ts tests/package`   |
| `test:treeshake` | `vitest run --config tests/package/vitest.config.ts tests/treeshake` |

`tests/package/vitest.config.ts` 为独立配置（node 环境、串行、240s 超时），不影响工作区 `vitest.config.ts` 与 `test:unit`。

## 3. 依赖变更（零新增外部依赖，全部复用 catalog 既有版本）

- `internal/generators` devDeps：`+@types/node`、`+vite`、`+vue`（catalog:）
- `internal/build` devDeps：`+@fit-internal/generators workspace:*`、`+@types/node`（catalog:）
- `packages/ui`、`packages/ai` devDeps：`+vite`（catalog:）
- 消费方夹具模板版本对齐 catalog（vue 3.6.0-rc.20 / vite 8.4.5 / @vitejs/plugin-vue 6.1.2 / typescript 5.9.3 / vue-tsc 3.4.4），独立安装无法使用 `catalog:` 协议故写死版本号。
- `pnpm-lock.yaml` 本地安装产生的改动已还原，未提交。

## 4. 验收证据（v2/ 内执行，2026-12-23 15:38–15:40）

| 命令                                                           | 结果                                                 |
| -------------------------------------------------------------- | ---------------------------------------------------- |
| `pnpm lint`                                                    | 0 warnings / 0 errors（65 文件）                     |
| `pnpm run format:check`                                        | All matched files use the correct format（102 文件） |
| `pnpm run typecheck`                                           | vue-tsc 通过，无输出                                 |
| `pnpm run test:unit`                                           | 1 文件 / 4 用例通过（18.41s）                        |
| `pnpm exec vitest run --config tests/package/vitest.config.ts` | 6 文件 / 41 用例通过（87.33s）                       |

41 用例分布：generator 9、vapor-plugin 10、build 8、auto-import 2、tarball 4、treeshake matrix 8。

TDD 红色基线（实现前）：generator/build/vapor-plugin 3 文件 9 failed / 8 skipped；auto-import 2 failed（unplugin-vue-components 路径）。全部转绿。

tarball 消费链路（tests/package/tarball.test.ts）：`pnpm pack` 应用 `publishConfig.exports` → 消费方独立安装（file: tgz）→ 全部子路径 `import.meta.resolve` 指向 dist → resolver/vite/icons 运行时 import 断言 → 消费方 vite build（JS/CSS 标记 + theme 仅 1 次）→ 消费方 `vue-tsc --noEmit` 通过。

摇树矩阵（tests/treeshake/matrix.test.ts）8 场景：自动导入单组件（B/C 零残留）、子路径按需（A+B，C 零残留）、未使用零残留、异步组件（首屏无 C，async chunk 含 C）、单图标（close 零残留）、resolver 路径（JS+CSS 关联）、full 全量（全标记 + theme 1 次）、根入口纯 JS 摇树。所有场景 theme marker 计数 ≤ 1。

## 5. 风险与环境发现

1. **npmmirror 缺 catalog pinned 版本**：`@vitejs/plugin-vue@6.1.2` 镜像最新仅 6.0.5，消费方独立安装必须显式 `--registry=https://registry.npmjs.org`（已固化进 tests/package/consumer.ts）。CI/国内网络环境需注意。
2. **vue Node ESM 互操作缺 vapor 导出**：Node 直接 import 产物根入口报 `does not provide an export named 'defineVaporComponent'`（CJS 互操作）。tarball probe 对根入口/full 仅做解析断言，运行时 import 限于 resolver/vite/icons；浏览器/vite 消费不受影响。
3. **根入口无按需 CSS**：根入口为纯 JS 再导出以保住摇树，`import { FitX } from '@fit-ui/ui'` 不会带 CSS。按需样式必须走子路径入口、自动导入插件或 resolver 路径；full 入口自带汇总样式。文档需向使用者明确。
4. **Windows 行尾**：`core.autocrlf=true` 与 oxfmt（LF）冲突，本 worktree 已局部设置 `core.autocrlf=false` 并对文本文件做内容保持的 CRLF→LF 规范化。Lead 集成时建议仓库级 `.gitattributes` 统一 `* text=auto eol=lf`。
5. **pnpm file: tarball 缓存**：pnpm 信任既有锁文件 integrity，tgz 内容变化不会自动重装；consumer helper 按 tgz sha256 失效并删除消费方锁文件强制重解析。
6. **构建后处理 CSS 方案**：Vite 8 lib 多入口 + cssCodeSplit 下组件入口不产 CSS，本管线用 `preprocessCSS` 确定性补产。若未来 Vite 行为变化需回归 build.test.ts 与 matrix。

## 6. 提交列表（Conventional Commits，中文）

1. `31e7f8c` feat(generators): 组件清单生成器与 Vapor 自动导入插件模板
2. `dd16ff7` feat(build): 多入口构建管线与确定性 CSS 拆分
3. `60a32bd` feat(packages): ui/ai 补充 vite devDependency 供构建管线使用
4. `94d5c2e` test(fixtures): 构建探针、消费方模板与自动导入验收夹具
5. `2dda6ba` test(package): 生成器、构建、Vapor 插件、自动导入与 tarball 消费测试
6. `059875b` test(treeshake): 八场景摇树矩阵（自动导入/子路径/异步/图标/resolver/full/根入口）
7. 本报告提交（docs(report): P01 交付报告）

评审修复轮（第 8 节）：

8. `39f519d` fix(build): sideEffects 补 full 源码入口并固定 production 构建消除 __file 泄漏
9. `226a80a` fix(generators): vapor 插件绑定识别精确化与组件命名/导出冲突 fail-fast
10. `5730e29` test(fixtures): 自动导入 dev 证据（transformRequest 注入且无运行时回退）
11. 本报告更新提交（docs(report): P01 评审修复记录与复验证据）

## 7. 未尽事项（移交 Lead）

- 根 `v2/package.json` scripts 接线（第 2 节清单）。
- **Lead 需更新锁文件**：`packages/ui|ai/package.json` 已补 `vite` devDependency（catalog 引用），本任务禁改 `pnpm-lock.yaml`，集成时需执行 `pnpm install` 同步锁文件。
- `packages/ui|ai` 真实组件的 `component.meta.ts` 落地与首次 `build:ui`/`build:ai` 全量验证（本任务以 build-probe 夹具验证管线）。
- 仓库级行尾策略（`.gitattributes`）决策。

## 8. 评审修复记录（CHANGES_REQUESTED 第一轮，2026-12-23）

### 8.1 修复清单

1. **[major] sideEffects 白名单缺 `./src/full.ts`**：dev exports `./full` → `src/full.ts`，消费侧仅用命名导出时 full.ts 的 `import './style'` 被摇掉导致全量样式丢失。已在 `internal/build/src/index.ts` 白名单补 `./src/full.ts`，并新增回归测试「源码消费 full：sideEffects 白名单保留全量样式」（build.test.ts：真实 vite build 以相对路径消费夹具 `src/full.ts`，断言 4 个组件类名齐全、theme marker 恰 1 次）。
2. **[major] dist 共享 chunk `__file` 泄漏构建机绝对路径**：根因为 Vite 8 以 `process.env.NODE_ENV` 判定 `isProduction`，vitest 环境（`NODE_ENV=test`）使 plugin-vue 走 dev 分支注入 `__file` 全路径。修复为构建期间显式固定 `NODE_ENV=production`（finally 恢复原值），产物不再含 `__file`。新增断言「产物不含构建机绝对路径/工作区路径」（扫描 dist 全部 .js：无盘符绝对路径、无 `MyCodeSpace`、无 `__file`）。夹具 dist 为 gitignore 产物，由测试 beforeAll 每次重建，无需提交。
3. **vapor-plugin `scriptHasBinding` 三处缺陷**：重写为 `scriptBindingKind`（区分 value/type 绑定）——① `import type` 整句与内联 `{ type X }` 说明符不再算运行时绑定；② 解构声明 `const { FitX } =` / `const [FitX] =` 识别为已有绑定；③ 普通 `<script>` 块顶层 import 同样去重（对模板可见）。**决策**：type-only 同名绑定采取 fail-fast 报错（注入运行时 import 会重复声明；别名注入则模板仍解析到 type 绑定，无法两全），报错信息指引消费方移除该 type import 或改名。新增 8 个分支测试（整句 type / 内联 type / type 别名 / 无关 type / 值别名 / 解构 / 普通 script / data-vapor-*）。
4. **vapor 标记误判**：`/\bvapor\b/` 会命中 `data-vapor-foo` 等自定义属性，改为精确 attribute 匹配 `/\svapor(?=[\s=/>]|$)/`（template `attrs.vapor` 检查本就精确），补测试。
5. **generators 校验缺失**：① ui 包组件名必须 `Fit` 前缀且非 `FitAi*`、ai 包必须 `FitAi*`，错误前缀由静默 `continue` 改为 throw；② 跨组件导出名冲突 fail-fast（根入口重复再导出/白名单歧义）。补 4 个测试（坏前缀 / FitAi 混入 ui / 非 FitAi 混入 ai / 导出冲突）。
6. **build `spawnSync` 未查 `.error`**：vue-tsc 进程未能启动（如未安装 ENOENT）时原报错为空输出，现附 `error.message` 可读报错。
7. **auto-import-probe 陈旧注释**：app.vue 注释由 unplugin-vue-components 更新为自研 `createVaporAutoImport` 插件。
8. **dev 证据补齐**：auto-import.test.ts 新增「dev 证据」用例——`vite.createServer`（端口 5301 strictPort，finally 关闭）`transformRequest('/src/app.vue')`，断言产物含注入的 `import ... fit-probe.vue` 且无 `createAssetComponent("FitProbe")` 运行时回退。

### 8.2 修复后复验证据（v2/ 内执行，2026-12-23 16:20–16:22）

| 命令                                                           | 结果                                                 |
| -------------------------------------------------------------- | ---------------------------------------------------- |
| `pnpm lint`                                                    | 0 warnings / 0 errors（65 文件）                     |
| `pnpm run format:check`                                        | All matched files use the correct format（102 文件） |
| `pnpm run typecheck`                                           | vue-tsc 通过，无输出                                 |
| `pnpm run test:unit`                                           | 1 文件 / 4 用例通过（17.10s）                        |
| `pnpm exec vitest run --config tests/package/vitest.config.ts` | 6 文件 / 56 用例通过（87.55s）                       |

56 用例分布：generator 13（+4）、vapor-plugin 18（+8）、build 10（+2）、auto-import 3（+1）、tarball 4、treeshake matrix 8。原 41 用例全部保持通过，新增 15 个回归用例全绿。
