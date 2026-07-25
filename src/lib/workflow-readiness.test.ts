import { describe, expect, it } from 'vitest'
import {
  assessWorkflowReadiness,
  readinessQuestions,
  type ReadinessAnswers,
} from './workflow-readiness'

function answersWith(score: 0 | 1 | 2): ReadinessAnswers {
  return Object.fromEntries(readinessQuestions.map(({ id }) => [id, score]))
}

describe('workflow readiness assessment', () => {
  it('waits until every operating question is answered', () => {
    expect(assessWorkflowReadiness({ owner: 2 })).toBeNull()
  })

  it('routes a well-defined workflow to the booking calendar', () => {
    expect(assessWorkflowReadiness(answersWith(2))).toMatchObject({
      band: 'review-ready',
      ctaTarget: '#schedule',
      focus: [],
      score: 10,
    })
  })

  it('routes a plausible workflow to prerequisite context', () => {
    expect(assessWorkflowReadiness(answersWith(1))).toMatchObject({
      band: 'prerequisites',
      ctaTarget: '#contact',
      score: 5,
    })
  })

  it('surfaces the lowest-scoring operating gaps first', () => {
    const result = assessWorkflowReadiness({
      action: 1,
      evidence: 2,
      owner: 0,
      system: 0,
      trigger: 2,
    })

    expect(result).toMatchObject({
      band: 'prerequisites',
      score: 5,
    })
    expect(result?.focus).toEqual([
      'Name one accountable workflow and exception owner.',
      'Identify the approved systems and authoritative records.',
      'Define the allowed action, approval gate, and stop path.',
    ])
  })

  it.each([
    [[0, 1, 1, 1, 1], 'discovery-gap'],
    [[1, 1, 1, 1, 1], 'prerequisites'],
    [[1, 1, 1, 2, 2], 'prerequisites'],
    [[1, 1, 2, 2, 2], 'review-ready'],
  ] as const)('uses the score boundaries', (values, band) => {
    const answers = Object.fromEntries(
      readinessQuestions.map(({ id }, index) => [id, values[index]]),
    ) as ReadinessAnswers

    expect(assessWorkflowReadiness(answers)?.band).toBe(band)
  })
})
