import { ArrowUpRight, RotateCcw } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import {
  assessWorkflowReadiness,
  readinessQuestions,
  type ReadinessAnswers,
  type ReadinessQuestion,
  type ReadinessResult,
} from '../lib/workflow-readiness'
import { cn } from '../lib/utils'
import { useHydratedReducedMotion } from '../lib/use-hydrated-reduced-motion'
import { ProofList } from './marketing-components'
import { Button } from './ui/button'

function Question({
  answer,
  index,
  onAnswer,
  question,
}: {
  answer?: number
  index: number
  onAnswer: (id: ReadinessQuestion['id'], score: 0 | 1 | 2) => void
  question: ReadinessQuestion
}) {
  return (
    <fieldset className="mt-3 rounded-md bg-[rgb(255_255_255_/_2.5%)] p-4">
      <legend className="pr-3 text-base font-semibold text-[var(--foreground)]">
        <span className="mr-2 text-[var(--proof)]">0{index + 1}</span>
        {question.prompt}
      </legend>
      <div className="mt-4 grid gap-2">
        {question.options.map((option) => {
          const id = `readiness-${question.id}-${option.score}`
          const selected = answer === option.score

          return (
            <label
              className={cn(
                'control-surface flex cursor-pointer items-start gap-3 rounded-md px-4 py-3 text-sm leading-6 transition focus-within:outline-none focus-within:ring-2 focus-within:ring-[var(--ring)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--background)]',
                selected
                  ? 'control-surface--selected text-[var(--foreground)]'
                  : 'text-[var(--foreground-muted)]',
              )}
              htmlFor={id}
              key={option.score}
            >
              <input
                checked={selected}
                className="mt-1 accent-[var(--action)]"
                id={id}
                name={`readiness-${question.id}`}
                onChange={() => onAnswer(question.id, option.score)}
                type="radio"
                value={option.score}
              />
              {option.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function WorkflowDiagnostic({
  onResult,
}: {
  onResult?: (result: ReadinessResult | null) => void
}) {
  const [answers, setAnswers] = useState<ReadinessAnswers>({})
  const reducedMotion = useHydratedReducedMotion()
  const result = useMemo(() => assessWorkflowReadiness(answers), [answers])
  const answeredCount = readinessQuestions.filter(
    ({ id }) => answers[id] !== undefined,
  ).length

  useEffect(() => {
    onResult?.(result)
  }, [onResult, result])

  const answerQuestion = (
    id: ReadinessQuestion['id'],
    score: 0 | 1 | 2,
  ) => {
    setAnswers((current) => ({ ...current, [id]: score }))
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
      <div className="photo-card surface-frame p-5 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-[var(--foreground-muted)]">
            {answeredCount} of {readinessQuestions.length} answered
          </p>
          {answeredCount ? (
            <button
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--proof-strong)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              onClick={() => setAnswers({})}
              type="button"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Reset
            </button>
          ) : null}
        </div>
        <div className="mt-2">
          {readinessQuestions.map((question, index) => (
            <Question
              answer={answers[question.id]}
              index={index}
              key={question.id}
              onAnswer={answerQuestion}
              question={question}
            />
          ))}
        </div>
      </div>

      <aside
        aria-live="polite"
        className="photo-card surface-frame p-6 lg:sticky lg:top-24"
      >
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          initial={reducedMotion ? false : { opacity: 0.62, y: 6 }}
          key={result ? `result-${result.score}` : `pending-${answeredCount}`}
          transition={{ duration: reducedMotion ? 0 : 0.2, ease: 'easeOut' }}
        >
          {result ? (
            <>
              <div className="text-sm font-semibold text-[var(--proof)]">
                Readiness score {result.score}/10
              </div>
              <h3 className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                {result.title}
              </h3>
              <p className="mt-4 text-sm leading-6 text-[var(--foreground-muted)]">
                {result.body}
              </p>
              {result.focus.length ? (
                <>
                  <h4 className="mt-6 text-sm font-semibold text-[var(--foreground)]">
                    Focus next
                  </h4>
                  <ProofList className="mt-3" items={result.focus} />
                </>
              ) : null}
              <Button className="mt-6" href={result.ctaTarget} size="lg">
                {result.ctaLabel}
                <ArrowUpRight aria-hidden="true" className="h-5 w-5" />
              </Button>
            </>
          ) : (
            <>
              <div className="text-sm font-semibold text-[var(--proof)]">
                Readiness score
              </div>
              <h3 className="mt-3 text-2xl font-semibold text-[var(--foreground)]">
                Complete all five questions.
              </h3>
              <p className="mt-4 text-sm leading-6 text-[var(--foreground-muted)]">
                The score measures operating clarity, not model capability. It does not
                send, store, or track your answers.
              </p>
              <ProofList
                className="mt-6"
                items={[
                  'One accountable owner',
                  'One observable trigger',
                  'Approved source systems',
                  'A bounded action and human gate',
                  'Representative evaluation evidence',
                ]}
              />
            </>
          )}
        </motion.div>
      </aside>
    </div>
  )
}
