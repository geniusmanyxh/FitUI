// 由 @fit-internal/generators 生成，禁止手改。

import { whitelist } from '../generated/whitelist'

const packageName = '@geniusmanyxh/fit-ai'

export interface FitResolverResult {
  name: string
  from: string
}

export function FitAiResolver(): (name: string) => FitResolverResult | undefined {
  return (name) => {
    if (!name.startsWith('FitAi')) return undefined
    const dir = whitelist[name]
    if (!dir) return undefined
    return { name, from: `${packageName}/${dir}` }
  }
}
