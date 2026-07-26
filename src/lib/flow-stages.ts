import { flowStageKinds } from '../content/site-content'

/**
 * Pairs each stage label with its canonical kind, derived from its position.
 * Every workflow runs through the same ordered stages, so the kind never has to
 * be repeated alongside the copy.
 */
export function toFlowStages(labels: readonly string[]) {
  return labels.map((label, index) => ({
    kind: flowStageKinds[Math.min(index, flowStageKinds.length - 1)],
    label,
  }))
}
