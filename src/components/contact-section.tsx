import { siteContent } from '../content/site-content'
import { bookingOpenedEvent } from '../lib/measurement'
import { ArrowGlyph } from './arrow-glyph'
import { LeadIntakeForm } from './lead-intake-form'
import { Button } from './ui/button'
import { WrittenTitle } from './written-title'

const { contact } = siteContent

type ContactSectionProps = {
  contactNotice: string
  onPrepareDraft: (mailTo: string) => boolean
}

function BookingBlock() {
  const { label, note, url } = contact.booking

  return (
    <div className="contact__booking" data-reveal>
      <Button data-umami-event={bookingOpenedEvent} href={url} rel="noreferrer" target="_blank">
        {label}
        <ArrowGlyph />
      </Button>
      <p>{note}</p>
    </div>
  )
}

// Both ways to start sit together: a booked call, or the written form.
export function ContactSection({ contactNotice, onPrepareDraft }: ContactSectionProps) {
  return (
    <section className="contact" id="schedule">
      <div className="contact__lead">
        <WrittenTitle text={contact.title} />
        <p data-reveal>{contact.body}</p>
        <BookingBlock />
      </div>
      <div className="contact__form" data-reveal id="contact">
        <LeadIntakeForm
          blockedNotice={contactNotice}
          formDescription={contact.form.body}
          formTitle={contact.form.title}
          onPrepareDraft={onPrepareDraft}
        />
      </div>
    </section>
  )
}
