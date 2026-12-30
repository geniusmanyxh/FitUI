import type { FitAiAttachment } from '@geniusmanyxh/fit-ai/attachments'

/** 本地示例附件类型。 */
export type SampleAttachmentKind = 'image' | 'file'

/** 本地示例附件规格（站内相对路径，由应用自身 public 目录提供，不请求外部 URL）。 */
export interface SampleAttachmentSpec {
  name: string
  size: number
  type: string
  url: string
}

/** 预置的图片与文件样例附件。 */
export const SAMPLE_ATTACHMENTS: Record<SampleAttachmentKind, SampleAttachmentSpec> = {
  image: {
    name: 'architecture.svg',
    size: 2048,
    type: 'image/svg+xml',
    url: '/mock-files/architecture.svg',
  },
  file: {
    name: 'release-checklist.md',
    size: 1536,
    type: 'text/markdown',
    url: '/mock-files/release-checklist.md',
  },
}

/** 构造一个待上传（pending）的本地示例附件。 */
export function createSampleAttachment(kind: SampleAttachmentKind, seq: number): FitAiAttachment {
  const sample = SAMPLE_ATTACHMENTS[kind]
  return {
    id: `att-${kind}-${seq}`,
    name: sample.name,
    size: sample.size,
    type: sample.type,
    url: sample.url,
    status: 'pending',
  }
}
