<script setup lang="ts" vapor>
import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import type { BundledLanguage } from 'shiki'
import { useFitAiLocale } from '../locale'
import {
  isHighlightableLang,
  parseMarkdownBlocks,
  toPlainLines,
  tokenTypeFromScopes,
} from './parse'
import type { FitAiCodeLine } from './parse'
import type { FitAiMarkdownProps } from './types'

const { content = '' } = defineProps<FitAiMarkdownProps>()
const { messages } = useFitAiLocale()

const blocks = computed(() => parseMarkdownBlocks(content))

// ---------- shiki 按需异步高亮（无受支持语言代码块不加载；加载前等宽纯文本降级） ----------

const highlighted = shallowRef<Record<string, FitAiCodeLine[]>>({})
// 竞态保护：仅最后一次 content 变更的异步结果生效；卸载后禁 setState
let highlightSeq = 0
let disposed = false
onScopeDispose(() => {
  disposed = true
  highlightSeq += 1
})

function codeKey(lang: string, code: string): string {
  return `${lang}\u0000${code}`
}

watch(
  blocks,
  (list) => {
    const seq = ++highlightSeq
    const wanted = new Set<string>()
    const pending: { key: string; lang: string; code: string }[] = []
    for (const block of list) {
      if (block.type !== 'code' || !block.code || !isHighlightableLang(block.lang)) continue
      const key = codeKey(block.lang, block.code)
      wanted.add(key)
      if (!(key in highlighted.value)) pending.push({ key, lang: block.lang, code: block.code })
    }
    // 流式增量：仅保留当前块的高亮结果，避免中间态缓存膨胀
    const current = highlighted.value
    const staleKeys = Object.keys(current).filter((key) => !wanted.has(key))
    if (staleKeys.length > 0) {
      const next = { ...current }
      for (const key of staleKeys) delete next[key]
      highlighted.value = next
    }
    if (pending.length === 0) return
    import('shiki')
      .then(async (shiki) => {
        if (disposed || seq !== highlightSeq) return
        const additions: Record<string, FitAiCodeLine[]> = {}
        for (const item of pending) {
          if (!(item.lang in shiki.bundledLanguages)) {
            additions[item.key] = toPlainLines(item.code)
            continue
          }
          const lines = await shiki.codeToTokensBase(item.code, {
            lang: item.lang as BundledLanguage,
            theme: 'github-light',
            includeExplanation: true,
          })
          additions[item.key] = lines.map((line) =>
            line.map((token) => ({ text: token.content, type: tokenTypeFromScopes(token) })),
          )
        }
        if (disposed || seq !== highlightSeq) return
        highlighted.value = { ...highlighted.value, ...additions }
      })
      .catch(() => {
        // chunk 加载失败优雅降级为等宽纯文本（toPlainLines 兜底），不产生未处理 rejection
      })
  },
  { immediate: true },
)

function linesFor(block: { lang: string; code: string }): FitAiCodeLine[] {
  const lines = highlighted.value[codeKey(block.lang, block.code)] ?? toPlainLines(block.code)
  // 空行以换行符占位，保持行高
  return lines.map((line) => (line.length > 0 ? line : [{ text: '\n', type: 'plain' as const }]))
}
</script>

<template>
  <div class="fit-ai-markdown">
    <template v-for="(block, index) in blocks" :key="index">
      <pre
        v-if="block.type === 'code'"
        class="fit-ai-markdown__pre"
        tabindex="0"
        role="group"
        :aria-label="
          block.lang ? messages.markdown.codeBlock(block.lang) : messages.markdown.codeBlockPlain
        "
      ><code class="fit-ai-markdown__code"><span
          v-for="(line, lineIndex) in linesFor(block)"
          :key="lineIndex"
          class="fit-ai-markdown__line"
        ><span
            v-for="(token, tokenIndex) in line"
            :key="tokenIndex"
            class="fit-ai-markdown__token"
            :class="`fit-ai-markdown__token--${token.type}`"
          >{{ token.text }}</span></span></code></pre>
      <div v-else class="fit-ai-markdown__block" v-html="block.html"></div>
    </template>
  </div>
</template>
