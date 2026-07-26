import { ArrowUpRight, Mail, ShieldCheck } from 'lucide-react'
import type { ChangeEvent, FormEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import {
  buildLeadMailTo,
  collectFirstTouchLeadAttribution,
  systemOptions,
  timingOptions,
  validateLeadIntake,
  type LeadIntakeField,
  type LeadIntakeValues,
} from '../lib/lead-intake'
import { submitLead } from '../lib/lead-submission'
import { foregroundHoverClass } from '../lib/style-classes'
import { hasTrustedInteraction } from '../lib/trusted-interaction'

type LeadIntakeFormProps = {
  blockedNotice?: string
  formDescription?: string
  formTitle: string
  onPrepareDraft: (mailTo: string) => boolean
}

type SubmissionState =
  | 'idle'
  | 'invalid'
  | 'blocked'
  | 'sending'
  | 'sent'
  | 'rejected'
  | 'prepared'
type FormErrors = Partial<Record<LeadIntakeField, string>>
type FormChangeEvent = ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
type UpdateValue = (field: keyof LeadIntakeValues) => (event: FormChangeEvent) => void

const fieldClassName =
  'mt-2 w-full rounded-md border border-[var(--field-border)] bg-[var(--surface-raised)] px-3 py-3 text-base text-[var(--foreground)] shadow-[inset_0_1px_0_rgb(255_255_255_/_5%)] outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-[var(--foreground-subtle)] aria-[invalid=true]:border-[var(--action)] aria-[invalid=true]:bg-[var(--action-wash)] focus:border-[var(--ring)] focus:ring-2 focus:ring-[var(--ring)]'
const labelClassName = 'text-sm font-semibold text-[var(--foreground)]'

function createInitialValues(): LeadIntakeValues {
  return {
    company: '',
    email: '',
    name: '',
    system: '',
    timing: '',
    website: '',
    workflow: '',
  }
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null

  return (
    <span className="mt-2 block text-sm text-[var(--action-hover)]" id={id}>
      {message}
    </span>
  )
}

type TextFieldProps = {
  autoComplete: string
  error?: string
  id: string
  label: string
  maxLength: number
  name: 'company' | 'email' | 'name'
  optional?: boolean
  required?: boolean
  type?: 'email' | 'text'
  updateValue: UpdateValue
  value: string
}

function TextField({
  autoComplete,
  error,
  id,
  label,
  maxLength,
  name,
  optional,
  required,
  type = 'text',
  updateValue,
  value,
}: TextFieldProps) {
  const errorId = `${id}-error`

  return (
    <div>
      <label className={labelClassName} htmlFor={id}>
        {label}{' '}
        {required ? <span aria-hidden="true">*</span> : null}
        {optional ? (
          <span className="font-normal text-[var(--foreground-subtle)]">(optional)</span>
        ) : null}
      </label>
      <input
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        autoComplete={autoComplete}
        className={fieldClassName}
        id={id}
        maxLength={maxLength}
        name={name}
        onChange={updateValue(name)}
        required={required}
        type={type}
        value={value}
      />
      <FieldError id={errorId} message={error} />
    </div>
  )
}

type SelectFieldProps = {
  error?: string
  id: string
  label: string
  name: 'system' | 'timing'
  options: readonly string[]
  updateValue: UpdateValue
  value: string
}

function SelectField({
  error,
  id,
  label,
  name,
  options,
  updateValue,
  value,
}: SelectFieldProps) {
  const errorId = `${id}-error`

  return (
    <div>
      <label className={labelClassName} htmlFor={id}>
        {label} <span aria-hidden="true">*</span>
      </label>
      <select
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        className={fieldClassName}
        id={id}
        name={name}
        onChange={updateValue(name)}
        required
        value={value}
      >
        <option value="">Select one</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <FieldError id={errorId} message={error} />
    </div>
  )
}

function FormHeader({
  description = 'Share enough context for a specific first reply. Required fields are marked.',
  title,
}: {
  description?: string
  title: string
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-[var(--proof-wash)] text-[var(--proof)]">
        <Mail aria-hidden="true" className="h-5 w-5" />
      </span>
      <div>
        <h3 className="text-xl font-semibold text-[var(--foreground)]">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-[var(--foreground-muted)]">
          {description}
        </p>
      </div>
    </div>
  )
}

function IdentityFields({
  errors,
  updateValue,
  values,
}: {
  errors: FormErrors
  updateValue: UpdateValue
  values: LeadIntakeValues
}) {
  return (
    <div className="mt-6 grid gap-5 sm:grid-cols-2">
      <TextField autoComplete="name" error={errors.name} id="lead-name" label="Name" maxLength={80} name="name" required updateValue={updateValue} value={values.name} />
      <TextField autoComplete="email" error={errors.email} id="lead-email" label="Work email" maxLength={254} name="email" required type="email" updateValue={updateValue} value={values.email} />
      <TextField autoComplete="organization" error={errors.company} id="lead-company" label="Company" maxLength={120} name="company" optional updateValue={updateValue} value={values.company} />
      <SelectField error={errors.system} id="lead-system" label="Current system" name="system" options={systemOptions} updateValue={updateValue} value={values.system} />
    </div>
  )
}

function WorkflowFields({
  errors,
  updateValue,
  values,
}: {
  errors: FormErrors
  updateValue: UpdateValue
  values: LeadIntakeValues
}) {
  return (
    <>
      <div className="mt-5">
        <label className={labelClassName} htmlFor="lead-workflow">
          Workflow to review <span aria-hidden="true">*</span>
        </label>
        <textarea
          aria-describedby={`lead-workflow-help${errors.workflow ? ' lead-workflow-error' : ''}`}
          aria-invalid={Boolean(errors.workflow)}
          className={`${fieldClassName} min-h-32 resize-y`}
          id="lead-workflow"
          maxLength={1500}
          name="workflow"
          onChange={updateValue('workflow')}
          placeholder="What happens today, who owns it, and where does the delay or error cost show up?"
          required
          value={values.workflow}
        />
        <span className="mt-2 block text-sm text-[var(--foreground-subtle)]" id="lead-workflow-help">
          Include the business result and the system underneath it.
        </span>
        <FieldError id="lead-workflow-error" message={errors.workflow} />
      </div>
      <div className="mt-5">
        <SelectField error={errors.timing} id="lead-timing" label="Timing" name="timing" options={timingOptions} updateValue={updateValue} value={values.timing} />
      </div>
    </>
  )
}

function Honeypot({ updateValue, value }: { updateValue: UpdateValue; value: string }) {
  return (
    <div aria-hidden="true" hidden>
      <label htmlFor="lead-website">Website</label>
      <input
        autoComplete="off"
        id="lead-website"
        name="website"
        onChange={updateValue('website')}
        tabIndex={-1}
        value={value}
      />
    </div>
  )
}

function initialAttribution() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return collectFirstTouchLeadAttribution('https://ahzi.tech/', '')
  }

  let storage: Storage | undefined
  try {
    storage = window.sessionStorage
  } catch {
    storage = undefined
  }

  return collectFirstTouchLeadAttribution(
    window.location.href,
    document.referrer,
    storage,
  )
}

function useLeadIntakeController(
  onPrepareDraft: LeadIntakeFormProps['onPrepareDraft'],
) {
  const [values, setValues] = useState(createInitialValues)
  const [errors, setErrors] = useState<FormErrors>({})
  const [submissionState, setSubmissionState] = useState<SubmissionState>('idle')
  const [preparedMailTo, setPreparedMailTo] = useState('')
  const [rejectionMessage, setRejectionMessage] = useState('')
  const [attribution] = useState(initialAttribution)
  const startedAtRef = useRef(0)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    startedAtRef.current = Date.now()
  }, [])

  const updateValue =
    (field: keyof LeadIntakeValues) =>
    (event: FormChangeEvent) => {
      setValues((current) => ({ ...current, [field]: event.target.value }))
      setErrors((current) => ({ ...current, [field]: undefined }))
      setSubmissionState('idle')
    }

  const focusFirstError = (fieldErrors: FormErrors) => {
    const firstInvalidField = Object.keys(fieldErrors)[0]
    if (!firstInvalidField) return

    window.requestAnimationFrame(() => {
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${firstInvalidField}"]`)
        ?.focus()
    })
  }

  /** Opens the email draft so a lead is never lost when the endpoint cannot confirm receipt. */
  const fallBackToDraft = () => {
    const mailTo = buildLeadMailTo(values, attribution)
    setPreparedMailTo(mailTo)
    setSubmissionState(onPrepareDraft(mailTo) ? 'prepared' : 'blocked')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submissionState === 'sending') return

    const result = validateLeadIntake(values, startedAtRef.current, Date.now())

    if (result.isSpam) {
      setSubmissionState('blocked')
      return
    }

    if (Object.keys(result.errors).length) {
      setErrors(result.errors)
      setSubmissionState('invalid')
      focusFirstError(result.errors)
      return
    }

    setErrors({})
    setRejectionMessage('')

    // A submit with no trusted interaction behind it never reaches the network.
    if (!hasTrustedInteraction()) {
      fallBackToDraft()
      return
    }

    setSubmissionState('sending')
    const outcome = await submitLead(values, attribution)

    if (outcome.status === 'sent') {
      setSubmissionState('sent')
      return
    }
    if (outcome.status === 'rejected') {
      setRejectionMessage(outcome.message)
      setSubmissionState('rejected')
      return
    }

    fallBackToDraft()
  }

  return {
    errors,
    formRef,
    handleSubmit,
    preparedMailTo,
    rejectionMessage,
    submissionState,
    updateValue,
    values,
  }
}

const alertStates: readonly SubmissionState[] = ['invalid', 'blocked', 'rejected']

function statusMessage(
  submissionState: SubmissionState,
  blockedNotice?: string,
  rejectionMessage?: string,
) {
  if (submissionState === 'invalid') {
    return 'Review the highlighted fields, then prepare the request again.'
  }
  if (submissionState === 'blocked') {
    return blockedNotice || 'The email draft did not open. Use the form controls, then try again.'
  }
  if (submissionState === 'rejected') {
    return `${rejectionMessage || 'That submission could not be accepted.'} Adjust the details and try again.`
  }
  if (submissionState === 'sending') {
    return 'Sending your workflow review request.'
  }
  if (submissionState === 'sent') {
    return 'Your request is in. It went straight to the Ahzi inbox, and you will get a specific first reply.'
  }
  if (submissionState === 'prepared') {
    return 'The request could not be delivered directly, so an email draft is ready instead. Send it to complete the workflow review request.'
  }
  return ''
}

function SubmissionFeedback({
  blockedNotice,
  preparedMailTo,
  rejectionMessage,
  submissionState,
}: {
  blockedNotice?: string
  preparedMailTo: string
  rejectionMessage: string
  submissionState: SubmissionState
}) {
  const message = statusMessage(submissionState, blockedNotice, rejectionMessage)
  if (!message) return null

  return (
    <div
      className="quiet-panel status-enter mt-5 rounded-md p-4 text-sm leading-6 text-[var(--foreground)]"
      role={alertStates.includes(submissionState) ? 'alert' : 'status'}
    >
      {message}
      {submissionState === 'prepared' && preparedMailTo ? (
        <>
          {' '}
          <a className={`font-semibold underline ${foregroundHoverClass}`} href={preparedMailTo}>
            Open the draft again.
          </a>
        </>
      ) : null}
    </div>
  )
}

function PrivacyNote() {
  return (
    <p className="mt-5 flex items-start gap-2 text-xs leading-5 text-[var(--foreground-subtle)]">
      <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      Your details go directly to Ahzi, with no third-party form service or analytics scripts in
      between. Sanitized campaign source stays in this browser tab and is sent with the request. If
      the request cannot be delivered, it falls back to an email draft on your device.
    </p>
  )
}

export function LeadIntakeForm({
  blockedNotice,
  formDescription,
  formTitle,
  onPrepareDraft,
}: LeadIntakeFormProps) {
  const {
    errors,
    formRef,
    handleSubmit,
    preparedMailTo,
    rejectionMessage,
    submissionState,
    updateValue,
    values,
  } = useLeadIntakeController(onPrepareDraft)
  const isSending = submissionState === 'sending'

  return (
    <form
      className="photo-card surface-frame p-5 sm:p-7"
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      ref={formRef}
    >
      <FormHeader description={formDescription} title={formTitle} />

      <IdentityFields
        errors={errors}
        updateValue={updateValue}
        values={values}
      />

      <WorkflowFields
        errors={errors}
        updateValue={updateValue}
        values={values}
      />
      <Honeypot
        updateValue={updateValue}
        value={values.website}
      />

      <button
        aria-busy={isSending}
        className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-md border border-transparent bg-[var(--action)] px-6 text-base font-semibold text-[var(--action-foreground)] shadow-[var(--control-shadow)] transition hover:bg-[var(--action-hover)] active:bg-[var(--action-pressed)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] disabled:opacity-70 sm:w-auto"
        data-slot="button"
        disabled={isSending}
        type="submit"
      >
        Prepare my review request
        <ArrowUpRight aria-hidden="true" className="h-5 w-5" />
      </button>

      <SubmissionFeedback
        blockedNotice={blockedNotice}
        preparedMailTo={preparedMailTo}
        rejectionMessage={rejectionMessage}
        submissionState={submissionState}
      />
      <PrivacyNote />
    </form>
  )
}
