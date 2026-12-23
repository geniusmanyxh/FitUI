/**
 * FitSkeleton / FitSkeletonItem — 骨架屏与单个占位元素。
 * 动效走 tokens 并尊重 prefers-reduced-motion；loading→内容切换 aria-busy/aria-live。
 */
import './style/index.css'

export { default as FitSkeleton } from './skeleton.vue'
export { default as FitSkeletonItem } from './skeleton-item.vue'
export type { FitSkeletonProps, FitSkeletonItemProps, FitSkeletonItemVariant } from './types'
