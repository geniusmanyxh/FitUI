export interface JobStepInfo {
  outcome?: string
  conclusion?: string
  outputs?: Record<string, string>
}

export function parseStepsJson(text: string): Record<string, JobStepInfo>
export function formatJobStatus(input: {
  job: string
  status: string
  steps?: Record<string, JobStepInfo>
}): string
export function main(argv?: string[]): number
