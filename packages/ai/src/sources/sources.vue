<script setup lang="ts" vapor>
import { computed, ref, useSlots } from 'vue'
import { useFitAiLocale } from '../locale'
import { isSafeSourceUrl } from './safe-url'
import type { FitAiSource, FitAiSourcesProps } from './types'

const { sources, label = undefined, max = undefined } = defineProps<FitAiSourcesProps>()
const emit = defineEmits<{
  'source-click': [source: FitAiSource]
}>()

const slots = useSlots()
const { messages } = useFitAiLocale()

const resolvedLabel = computed(() => label ?? messages.value.sources.label)
const expanded = ref(false)
const limit = computed(() => {
  const value = max
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined
  const floored = Math.floor(value)
  return floored > 0 ? floored : undefined
})
const canCollapse = computed(() => {
  const limitValue = limit.value
  return limitValue !== undefined && sources.length > limitValue
})
const visibleSources = computed(() => {
  const limitValue = limit.value
  if (limitValue === undefined || expanded.value) return sources
  return sources.slice(0, limitValue)
})
const hiddenCount = computed(() => Math.max(sources.length - visibleSources.value.length, 0))
const showRoot = computed(() => sources.length > 0 || Boolean(slots.empty))
const toggleText = computed(() =>
  expanded.value
    ? messages.value.sources.showLess
    : messages.value.sources.showMore(hiddenCount.value),
)

function sourceHref(source: FitAiSource): string | undefined {
  const url = source.url
  if (typeof url !== 'string') return undefined
  const trimmed = url.trim()
  return isSafeSourceUrl(trimmed) ? trimmed : undefined
}

function isUnsafeUrl(source: FitAiSource): boolean {
  return (
    typeof source.url === 'string' && source.url.trim() !== '' && sourceHref(source) === undefined
  )
}

function handleClick(source: FitAiSource) {
  emit('source-click', source)
}
</script>

<template>
  <div v-if="showRoot" class="fit-ai-sources" role="group" :aria-label="resolvedLabel">
    <ol v-if="visibleSources.length > 0" class="fit-ai-sources__list">
      <li v-for="(source, index) in visibleSources" :key="source.id" class="fit-ai-sources__item">
        <span class="fit-ai-sources__index" aria-hidden="true">{{ index + 1 }}</span>
        <div class="fit-ai-sources__content">
          <slot name="item" :source="source" :index="index">
            <a
              v-if="sourceHref(source)"
              class="fit-ai-sources__link"
              :href="sourceHref(source)"
              target="_blank"
              rel="noopener noreferrer"
              @click="handleClick(source)"
            >
              <span class="fit-ai-sources__title">{{ source.title }}</span>
              <svg class="fit-ai-sources__external" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M14 4h6v6m0-6-9 9M19 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </a>
            <button
              v-else
              type="button"
              class="fit-ai-sources__trigger"
              :class="{ 'is-unsafe': isUnsafeUrl(source) }"
              @click="handleClick(source)"
            >
              <span class="fit-ai-sources__title">{{ source.title }}</span>
            </button>
            <p v-if="source.site || source.snippet" class="fit-ai-sources__meta">
              <span v-if="source.site" class="fit-ai-sources__site">{{ source.site }}</span>
              <span v-if="source.snippet" class="fit-ai-sources__snippet">{{
                source.snippet
              }}</span>
            </p>
          </slot>
        </div>
      </li>
    </ol>
    <div v-else class="fit-ai-sources__empty">
      <slot name="empty" />
    </div>
    <button
      v-if="canCollapse"
      type="button"
      class="fit-ai-sources__toggle"
      :aria-expanded="expanded ? 'true' : 'false'"
      @click="expanded = !expanded"
    >
      {{ toggleText }}
    </button>
  </div>
</template>
