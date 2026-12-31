# AI 工作台参考应用

`apps/ai-workspace-example/`（workspace 包 `@fit-apps/ai-workspace-example`）是 FitUI 2.0 的 AI 工作台参考应用：使用 Vue Vapor、Vite 与 `@geniusmanyxh/fit-ai` 全部 Beta.3 AI 组件，配合本地模拟流式服务，完整演示会话、流式回答、停止与失败重试、Markdown 与来源引用、历史消息分页与乱序丢弃等流程。应用不请求任何外部网络或模型 API，无需 API Key。

## 运行与构建

```sh
# 本地开发（默认端口 5163，strictPort）
pnpm ai-workspace-example:dev

# 生产构建
pnpm ai-workspace-example:build
```

应用入口使用 `createVaporApp()`，全部 `.vue` 文件使用 `<script setup lang="ts" vapor>`；仅导入 `@geniusmanyxh/fit-ui` 与 `@geniusmanyxh/fit-ai` 的公开子路径及 `/style`，不依赖内部包或仓库源码，也不引入路由、状态库或 Markdown 库。主题通过 `?theme=light|dark` 与 `localStorage(fit-theme)` 持久化，`index.html` 内联脚本避免首屏闪烁。

## 完整流程

1. 会话管理：左侧会话列表支持新建、切换、重命名、分组折叠与删除；工具栏支持清空当前会话（带确认弹窗与消息提示）。
2. 空会话欢迎：空会话展示欢迎区、系统提示气泡与快捷提示词；选择提示词后填入输入区。
3. 附件：添加本地示例图片 / 文件，展示等待上传、上传中、上传完成与上传失败状态，可移除并随消息一起发送。
4. 流式回答：发送消息后依次出现用户气泡与助手气泡，状态从 `pending` 进入 `streaming`，最终变为 `completed`；检查器同步展示思考进度摘要与模拟工具调用状态。
5. 停止生成：生成中点击停止按钮，消息状态置为 `cancelled`，已生成内容保留。
6. 失败与重试：开启「下一次回答失败」后，回答产出 2 个分片后进入 `error` 态；重试、重新生成、复制（成功 / 失败）与赞 / 踩反馈均可验证。
7. Markdown、代码块与来源：回答包含标题、列表、加粗、行内代码与围栏代码块；来源列表可展开其余来源，外链仅使用文档样例域名，另有本地无链接来源。
8. 后续问题：回答完成后展示后续问题，点击后填入输入区。
9. 历史消息与阅读位置：长会话「发布检查清单」上翻或点击加载更早消息，分页 prepend 后保持原阅读位置；上滚暂停跟随，新消息到达显示回底按钮，点击恢复跟随。
10. 会话隔离：切换或新建会话时取消旧流式任务，乱序与迟到分片被丢弃并记录到操作日志与统计。
11. 输入区状态：生成中显示停止按钮与「正在生成回复」状态；附件上传中或未选择会话时输入区禁用。
12. 主题与视口：亮 / 暗主题切换并持久化；1440、1280、768、390 四档视口无横向溢出且布局可用。

## 组件对应关系

| 组件                 | 应用中的职责                                             |
| -------------------- | -------------------------------------------------------- |
| `FitAiConversations` | 历史会话列表：分组、置顶、切换、重命名与计数页脚         |
| `FitAiWelcome`       | 空会话欢迎区，内嵌系统提示气泡与快捷提示词               |
| `FitAiPrompts`       | 快捷提示词选择并填入输入区                               |
| `FitAiSender`        | 消息输入、Enter 发送、Shift+Enter 换行、停止生成与加载态 |
| `FitAiBubbleList`    | 消息列表：历史加载、分批渲染、阅读位置保持与回底         |
| `FitAiBubble`        | 消息气泡（含欢迎区系统提示气泡）                         |
| `FitAiMarkdown`      | 回答 Markdown、代码高亮与模拟说明文本                    |
| `FitAiActions`       | 复制、重试、赞 / 踩反馈与自定义「重新生成」操作          |
| `FitAiSources`       | 来源引用、展开其余来源与点击记录                         |
| `FitAiAttachments`   | 待发送附件与已发送附件展示、状态与移除                   |
| `FitAiThinking`      | 回答检查器中的思考进度摘要与用时                         |
| `FitAiToolCall`      | 模拟工具调用的状态、参数、结果、错误与重试               |
| `FitAiSuggestion`    | 回答后的后续问题，点击填入输入区                         |
| 核心组件             | 按钮、标签、对话框、选择器、开关、卡片与消息提示等       |

## 本地模拟流

模拟服务位于 `src/api/mock-stream.ts`，按 `FitAiMessage` 状态机在浏览器内存中产出思考进度、工具调用与分片；全部计时器、监听器与异步任务可随停止、切换会话、清空或卸载取消。

右侧「模拟控制」面板提供：

- 分片间隔：80 / 200 / 400 ms。
- 下一次回答失败：产出 2 个分片后进入错误态，用于验证错误提示与重试。
- 乱序 / 迟到分片：流中插入旧序号迟到分片，停止或切换会话后仍投递迟到分片，均被丢弃并计数。
- 历史加载失败：下一次加载更早历史消息失败，可重试。
- 附件上传失败：下一次附件上传进入失败态；存在失败附件时输入区禁用，移除后可继续添加或发送。
- 统计与操作日志：生成、完成、停止、失败、丢弃迟到分片、历史加载、附件上传次数与最近 40 条日志。

## 验证方式

- 单元测试：`apps/ai-workspace-example/src/__tests__/` 覆盖模拟流状态机、数据构造、store 与源码约束。
- tarball 独立消费：`tests/consumer/ai-workspace-example.test.ts` 在仓库外夹具安装真实 `@geniusmanyxh/fit-ui` 与 `@geniusmanyxh/fit-ai` tarball，执行严格类型检查与生产构建。
- 浏览器验收：`tests/e2e/ai-workspace-example/`（Chromium 四档视口、明暗主题与 12 项流程）、`tests/visual/ai-workspace-example/`（明暗基准）、`tests/accessibility/ai-workspace-example/`（axe 零 serious/critical）。
- 门禁接入：根脚本 `ai-workspace-example:dev` / `ai-workspace-example:build` 已加入 `scripts/verify.mjs`、`scripts/verify-release.mjs` 与 `scripts/ci.mjs` 集成流程。

## 限制

- 所有数据仅在浏览器内存中生成，不持久化，刷新页面后恢复种子数据。
- 模拟流与附件上传为本地计时器实现，不代表真实模型或上传服务的性能与协议。
- 示例来源外链指向 `fitui.example.com` 样例域名，仅用于演示安全 URL 校验与点击记录。
- 完整已知边界（含 Beta.3 性能与环境依赖）见[已知限制](/guide/known-limitations)；常见问题见[常见问题](/guide/faq)。
