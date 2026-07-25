export type ReadinessOption = {
  label: string
  score: 0 | 1 | 2
}

export type ReadinessQuestion = {
  id: 'action' | 'evidence' | 'owner' | 'system' | 'trigger'
  prompt: string
  options: readonly ReadinessOption[]
}

export type ReadinessAnswers = Partial<
  Record<ReadinessQuestion['id'], ReadinessOption['score']>
>

export type ReadinessBand = 'discovery-gap' | 'prerequisites' | 'review-ready'

export type ReadinessResult = {
  band: ReadinessBand
  body: string
  ctaLabel: string
  ctaTarget: '#contact' | '#schedule'
  focus: readonly string[]
  score: number
  title: string
}

export const readinessQuestions = [
  {
    id: 'owner',
    prompt: 'Who owns the workflow and its exceptions?',
    options: [
      { label: 'Ownership is shared or unclear', score: 0 },
      { label: 'A likely owner exists but authority is not explicit', score: 1 },
      { label: 'One accountable owner can approve the boundary', score: 2 },
    ],
  },
  {
    id: 'trigger',
    prompt: 'What event starts the work?',
    options: [
      { label: 'The work begins inconsistently', score: 0 },
      { label: 'A common trigger exists with exceptions', score: 1 },
      { label: 'The trigger is observable and repeatable', score: 2 },
    ],
  },
  {
    id: 'system',
    prompt: 'Where does the agent read the operating context?',
    options: [
      { label: 'Context lives mainly in people or private notes', score: 0 },
      { label: 'Some records exist but access or authority is unclear', score: 1 },
      { label: 'Approved systems and source records are known', score: 2 },
    ],
  },
  {
    id: 'action',
    prompt: 'What action may the agent take?',
    options: [
      { label: 'The action and forbidden boundary are not defined', score: 0 },
      { label: 'The action is known but approval rules are incomplete', score: 1 },
      { label: 'Allowed actions, human gates, and stop paths are explicit', score: 2 },
    ],
  },
  {
    id: 'evidence',
    prompt: 'How will the team judge the result?',
    options: [
      { label: 'There are no representative examples or acceptance rules', score: 0 },
      { label: 'Examples exist but the release decision is subjective', score: 1 },
      { label: 'Representative cases and decision criteria are available', score: 2 },
    ],
  },
] as const satisfies readonly ReadinessQuestion[]

const focusLabels: Record<ReadinessQuestion['id'], string> = {
  action: 'Define the allowed action, approval gate, and stop path.',
  evidence: 'Collect representative cases and write the release decision criteria.',
  owner: 'Name one accountable workflow and exception owner.',
  system: 'Identify the approved systems and authoritative records.',
  trigger: 'Choose one observable event that starts the workflow.',
}

function bandForScore(score: number): ReadinessBand {
  if (score >= 8) return 'review-ready'
  if (score >= 5) return 'prerequisites'
  return 'discovery-gap'
}

export function assessWorkflowReadiness(
  answers: ReadinessAnswers,
): ReadinessResult | null {
  const complete = readinessQuestions.every(({ id }) => answers[id] !== undefined)
  if (!complete) return null

  const score = readinessQuestions.reduce(
    (total, { id }) => total + (answers[id] ?? 0),
    0,
  )
  const band = bandForScore(score)
  const focus = readinessQuestions
    .filter(({ id }) => (answers[id] ?? 0) < 2)
    .sort((left, right) => (answers[left.id] ?? 0) - (answers[right.id] ?? 0))
    .slice(0, 3)
    .map(({ id }) => focusLabels[id])

  if (band === 'review-ready') {
    return {
      band,
      body:
        'The workflow has enough operating structure for a focused review. The next step is to test the riskiest boundary before committing to a build.',
      ctaLabel: 'Book the workflow review',
      ctaTarget: '#schedule',
      focus,
      score,
      title: 'Ready for a workflow review',
    }
  }

  if (band === 'prerequisites') {
    return {
      band,
      body:
        'The workflow is a plausible candidate, but one or more operating prerequisites should be made explicit before implementation.',
      ctaLabel: 'Share the workflow context',
      ctaTarget: '#contact',
      focus,
      score,
      title: 'Promising, with prerequisites',
    }
  }

  return {
    band,
    body:
      'The opportunity needs discovery before an agent build. Clarifying ownership, systems, and the decision boundary will prevent a costly prototype.',
    ctaLabel: 'Share the discovery gap',
    ctaTarget: '#contact',
    focus,
    score,
    title: 'Start with workflow discovery',
  }
}
