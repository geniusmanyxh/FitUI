import type { SkippedStep, StepDefinition } from './lib/step-runner.mjs'

export const FLOWS: Record<'pr' | 'integration' | 'nightly' | 'perf' | 'release', StepDefinition[]>
export function readPackageScripts(projectRoot?: string): Record<string, string>
export function resolveFlowSteps(
  flow: string,
  options?: { pkgScripts?: Record<string, string>; root?: string },
): { steps: StepDefinition[]; skipped: SkippedStep[] }
export function parseChangesEnv(value?: string | null): Record<string, boolean> | null
export function shouldRunStep(
  step: StepDefinition,
  changes: Record<string, boolean> | null,
): boolean
export function selectFlowSteps(
  flow: string,
  options?: {
    changes?: Record<string, boolean> | null
    pkgScripts?: Record<string, string>
    root?: string
  },
): { steps: StepDefinition[]; skipped: SkippedStep[] }
export function main(argv?: string[]): number
