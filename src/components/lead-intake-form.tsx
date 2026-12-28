import type { ChangeEvent, FormEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import {
  addLeadDraft,
  buildLeadMailTo,
  collectFirstTouchLeadAttribution,
  systemOptions,
  timingOptions,
  validateLeadIntake,
  type LeadIntakeField,
  type LeadIntakeValues,
} from '../lib/lead-intake'
import { onLeadDraft } from '../lib/lead-draft'
import { submitLead } from '../lib/lead-submission'
import { countsVisits, formSentEvent, recordEvent } from '../lib/measurement'
import { hasTrustedInteraction } from '../lib/trusted-interaction'
import { useHydrated } from './use-hydrated'

type LeadIntakeFormProps = {
  blockedNotice?: string
  formDescription: string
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

const fieldClassName = 'lead-form__field'
const wideFieldClassName = `${fieldClassName} lead-form__field--wide`
const labelClassName = 'lead-form__label'
const controlClassName = 'lead-form__control'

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

// The prerendered form can be filled in before this script runs.
function readValues(form: HTMLFormElement): LeadIntakeValues {
  return { ...createInitialValues(), ...Object.fromEntries(new FormData(form)) }
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null

  return (
    <span className="lead-form__error" id={id}>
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
  wide?: boolean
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
  wide,
}: TextFieldProps) {
  const errorId = `${id}-error`

  return (
    <div className={wide ? wideFieldClassName : fieldClassName}>
      <label className={labelClassName} htmlFor={id}>
        {label}{' '}
        {required ? <span aria-hidden="true">*</span> : null}
        {optional ? '(optional)' : null}
      </label>
      <input
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        autoComplete={autoComplete}
        className={controlClassName}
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
    <div className={fieldClassName}>
      <label className={labelClassName} htmlFor={id}>
        {label} <span aria-hidden="true">*</span>
      </label>
      <select
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        className={`${controlClassName} lead-form__control--select`}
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
  description,
  title,
}: {
  description: string
  title: string
}) {
  return (
    <div>
      <h3 className="lead-form__title">{title}</h3>
      <p className="lead-form__intro">{description}</p>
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
    <>
      <TextField autoComplete="name" error={errors.name} id="lead-name" label="Name" maxLength={80} name="name" required updateValue={updateValue} value={values.name} />
      <TextField autoComplete="email" error={errors.email} id="lead-email" label="Work email" maxLength={254} name="email" required type="email" updateValue={updateValue} value={values.email} />
      <TextField autoComplete="organization" error={errors.company} id="lead-company" label="Company" maxLength={120} name="company" optional updateValue={updateValue} value={values.company} wide />
      <SelectField error={errors.system} id="lead-system" label="Where does the work live today?" name="system" options={systemOptions} updateValue={updateValue} value={values.system} />
    </>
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
      <SelectField error={errors.timing} id="lead-timing" label="When do you want to start?" name="timing" options={timingOptions} updateValue={updateValue} value={values.timing} />
      <div className={wideFieldClassName}>
        <label className={labelClassName} htmlFor="lead-workflow">
          What do you need built, fixed or written down? <span aria-hidden="true">*</span>
        </label>
        <textarea
          aria-describedby={`lead-workflow-help${errors.workflow ? ' lead-workflow-error' : ''}`}
          aria-invalid={Boolean(errors.workflow)}
          className={`${controlClassName} lead-form__control--textarea`}
          id="lead-workflow"
          maxLength={1500}
          name="workflow"
          onChange={updateValue('workflow')}
          placeholder="What happens today, who does it, and where it goes wrong or takes too long."
          required
          value={values.workflow}
        />
        <span className="lead-form__hint" id="lead-workflow-help">
          Name the result you want and the systems involved.
        </span>
        <FieldError id="lead-workflow-error" message={errors.workflow} />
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
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (formRef.current) setValues(readValues(formRef.current))
  }, [])

  useEffect(
    () =>
      onLeadDraft((draft) => {
        setValues((current) => addLeadDraft(current, draft))
        setErrors({})
        setSubmissionState('idle')
      }),
    [],
  )

  const updateValue =
    (field: keyof LeadIntakeValues) =>
    (event: FormChangeEvent) => {
      setValues((current) => ({ ...current, [field]: event.target.value }))
      setErrors((current) => ({ ...current, [field]: undefined }))
      setSubmissionState('idle')
    }

  const focusFirstError = () => {
    window.requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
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

    const result = validateLeadIntake(values, window.performance.now())

    if (result.isSpam) {
      setSubmissionState('blocked')
      return
    }

    if (Object.keys(result.errors).length) {
      setErrors(result.errors)
      setSubmissionState('invalid')
      focusFirstError()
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
      recordEvent(formSentEvent)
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
    return 'Not sent yet. Correct the fields that show an error, then send it again.'
  }
  if (submissionState === 'blocked') {
    return blockedNotice || 'Not sent. The form was filled in automatically, or sent too soon after the page opened. Reload the page, then try again.'
  }
  if (submissionState === 'rejected') {
    return `${rejectionMessage || 'The form was not accepted.'} Check your details, then try again.`
  }
  if (submissionState === 'sending') {
    return 'Sending your details to Ahzi.'
  }
  if (submissionState === 'sent') {
    return 'Sent. Your details are in the Ahzi inbox. Ahzi will reply to your work email.'
  }
  if (submissionState === 'prepared') {
    return 'The form could not be delivered, so an email draft is ready instead. Send that email to reach Ahzi.'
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
      className="lead-form__status"
      role={alertStates.includes(submissionState) ? 'alert' : 'status'}
    >
      {message}
      {submissionState === 'prepared' && preparedMailTo ? (
        <>
          {' '}
          <a className="lead-form__link" href={preparedMailTo}>
            Open the draft again.
          </a>
        </>
      ) : null}
    </div>
  )
}

function PrivacyNote() {
  return (
    <p className="lead-form__privacy">
      Your details go to Ahzi’s own Google Workspace, not to a form service. This browser tab
      remembers the first page you opened here and the site or campaign link that led to it. Both
      are sent with the form. If the form cannot be delivered, an email draft opens on your device
      instead.
      {countsVisits
        ? ' Umami counts visits to this site without cookies. It does not receive what you write here.'
        : null}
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
  // Without the page's script a browser would put the answers in the address bar.
  const canSend = useHydrated() && !isSending && submissionState !== 'sent'

  return (
    <form
      className="lead-form"
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      ref={formRef}
    >
      <FormHeader description={formDescription} title={formTitle} />

      <div className="lead-form__grid">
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
      </div>
      <Honeypot
        updateValue={updateValue}
        value={values.website}
      />

      <button
        aria-busy={isSending}
        className="lead-form__submit"
        disabled={!canSend}
        type="submit"
      >
        Send It to Ahzi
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
