// 统一脚本接口占位：命令接口已在阶段 0 固化，实现由对应任务交付。
// 用法：node scripts/pending.mjs <任务编号> <命令名>
const [task, command] = process.argv.slice(2)
console.error(
  `[pending] 命令 ${command ?? '(未命名)'} 由任务 ${task ?? '(未知)'} 交付，尚未实现。见 docs/superpowers/tasks/。`,
)
process.exit(1)
