<script setup lang="ts" vapor>
import { computed, ref, useSlots } from 'vue'
import { useConfig } from '@fit-internal/composables'
import { useFitAiLocale } from '../locale'
import type { FitAiAttachment, FitAiAttachmentsProps, FitAiAttachmentStatus } from './types'
import { formatAttachmentSize, isImageAttachment, isSafeAttachmentUrl } from './utils'

const {
  items,
  removable = false,
  disabled = false,
  label = undefined,
  size: sizeProp = undefined,
} = defineProps<FitAiAttachmentsProps>()
const emit = defineEmits<{
  remove: [item: FitAiAttachment]
  select: [item: FitAiAttachment]
}>()

const config = useConfig()
const { messages } = useFitAiLocale()
const slots = useSlots()

const size = computed(() => sizeProp ?? config.size.value)
const resolvedLabel = computed(() => label ?? messages.value.attachments.label)
const resolvedDisabled = computed(() => disabled)
const showRoot = computed(() => items.length > 0 || Boolean(slots.empty))
const failedImages = ref<Record<string, boolean>>({})

function statusOf(item: FitAiAttachment): FitAiAttachmentStatus {
  return item.status ?? 'done'
}

function statusText(item: FitAiAttachment): string {
  return messages.value.attachments.status[statusOf(item)]
}

function safeSrc(item: FitAiAttachment): string | undefined {
  const url = item.url
  if (typeof url !== 'string') return undefined
  const trimmed = url.trim()
  return isSafeAttachmentUrl(trimmed) ? trimmed : undefined
}

function imageKey(item: FitAiAttachment): string {
  return `${item.id}|${item.url ?? ''}`
}

function showThumbnail(item: FitAiAttachment): boolean {
  return (
    isImageAttachment(item) && safeSrc(item) !== undefined && !failedImages.value[imageKey(item)]
  )
}

function markImageFailed(item: FitAiAttachment) {
  const key = imageKey(item)
  if (failedImages.value[key]) return
  failedImages.value = { ...failedImages.value, [key]: true }
}

function removeLabel(item: FitAiAttachment): string {
  return messages.value.attachments.remove(item.name)
}

function handleSelect(item: FitAiAttachment) {
  if (resolvedDisabled.value) return
  emit('select', item)
}

function handleRemove(item: FitAiAttachment) {
  if (resolvedDisabled.value) return
  emit('remove', item)
}
</script>

<template>
  <div
    v-if="showRoot"
    class="fit-ai-attachments"
    :class="[`fit-ai-attachments--${size}`, { 'is-disabled': resolvedDisabled }]"
    role="group"
    :aria-label="resolvedLabel"
  >
    <ul v-if="items.length > 0" class="fit-ai-attachments__list">
      <li
        v-for="(item, index) in items"
        :key="item.id"
        class="fit-ai-attachments__item"
        :class="[`is-${statusOf(item)}`, { 'is-image': isImageAttachment(item) }]"
        :aria-busy="statusOf(item) === 'uploading' ? 'true' : undefined"
      >
        <slot
          name="item"
          :item="item"
          :index="index"
          :status="statusOf(item)"
          :disabled="resolvedDisabled"
        >
          <button
            type="button"
            class="fit-ai-attachments__main"
            :disabled="resolvedDisabled"
            @click="handleSelect(item)"
          >
            <span class="fit-ai-attachments__preview">
              <img
                v-if="showThumbnail(item)"
                class="fit-ai-attachments__thumb"
                :src="safeSrc(item)"
                :alt="item.name"
                @error="markImageFailed(item)"
              />
              <svg v-else class="fit-ai-attachments__icon" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5zm0 0v5h5M9 13h6M9 17h6"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              <span
                v-if="statusOf(item) === 'uploading'"
                class="fit-ai-attachments__spinner"
                aria-hidden="true"
              ></span>
            </span>
            <span class="fit-ai-attachments__info">
              <span
                class="fit-ai-attachments__name"
                :title="item.name"
                :aria-hidden="showThumbnail(item) ? 'true' : undefined"
                >{{ item.name }}</span
              >
              <span v-if="formatAttachmentSize(item.size)" class="fit-ai-attachments__size">{{
                formatAttachmentSize(item.size)
              }}</span>
              <span
                v-if="statusText(item)"
                class="fit-ai-attachments__status"
                :class="`fit-ai-attachments__status--${statusOf(item)}`"
                role="status"
                >{{ statusText(item) }}</span
              >
            </span>
          </button>
        </slot>
        <button
          v-if="removable"
          type="button"
          class="fit-ai-attachments__remove"
          :aria-label="removeLabel(item)"
          :disabled="resolvedDisabled"
          @click="handleRemove(item)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </button>
      </li>
    </ul>
    <div v-else class="fit-ai-attachments__empty">
      <slot name="empty" />
    </div>
  </div>
</template>
