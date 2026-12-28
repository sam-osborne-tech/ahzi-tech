// The practice on the lesson page. It works without any other code, sends nothing and
// keeps nothing.
(() => {
  const find = (selector, from = document) => from.querySelector(selector)
  const all = (selector, from = document) => [...from.querySelectorAll(selector)]
  const replies = JSON.parse(find('#replies').textContent)
  const record = { decision: '', logged: false }

  // Shows something that was hidden and lets it move in once.
  function show(element) {
    element.hidden = false
    element.dataset.fresh = ''
  }

  // A status is emptied first, so the same words are read out again.
  function say(element, words) {
    element.textContent = ''
    window.setTimeout(() => {
      element.textContent = words
    }, 60)
  }

  /* Copy buttons */
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      const field = document.createElement('textarea')
      field.value = text
      field.style.position = 'fixed'
      document.body.append(field)
      field.select()
      const done = document.execCommand('copy')
      field.remove()
      return done
    }
  }

  all('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const source = document.getElementById(button.dataset.copy)
      const done = await copy((source.content ?? source).textContent)
      button.focus()
      say(find('[role="status"]', button.parentElement), done ? 'Copied' : 'Your browser did not allow the copy. Select the text instead.')
    })
  })

  /* Chapters */
  const video = find('video')
  const seeks = all('[data-seek]')

  function markChapter() {
    const now = seeks.filter((button) => Number(button.dataset.seek) <= video.currentTime + 0.05).pop()
    seeks.forEach((button) => {
      if (button === now && !(video.paused && video.currentTime === 0)) button.setAttribute('aria-current', 'true')
      else button.removeAttribute('aria-current')
    })
  }

  if (video) {
    seeks.forEach((button) => {
      button.addEventListener('click', () => {
        video.currentTime = Number(button.dataset.seek)
        say(find('[data-now]'), `Playing ${find('b', button).textContent}`)
        video.play()?.catch(() => {})
      })
    })
    video.addEventListener('timeupdate', markChapter)
    video.addEventListener('seeked', markChapter)
  }

  /* Which tray */
  function giveAnswer(fieldset, right, words) {
    const answer = find('[data-answer]', fieldset)
    answer.dataset.right = right
    answer.textContent = words
    answer.hidden = false
  }

  find('#sorting').addEventListener('submit', (event) => {
    event.preventDefault()
    const rows = all('[data-ask]', event.currentTarget)
    const chosen = (row) => find('input:checked', row)
    const open = rows.filter((row) => !chosen(row))
    if (open.length > 0) {
      say(find('[data-sorted]'), `Choose a tray for ${open.length === 1 ? 'the last one' : `${open.length} more`}: ${open.map((row) => find('legend', row).textContent).join('; ')}.`)
      find('input', open[0]).focus()
      return
    }
    let right = 0
    rows.forEach((row) => {
      const good = chosen(row).value === row.dataset.right
      const { bin, why } = replies.sorting[row.dataset.ask]
      if (good) right += 1
      giveAnswer(row, good, good ? `Right. ${why}` : `This one goes in “${bin}.” ${why}`)
    })
    say(find('[data-sorted]'), right === rows.length ? `All ${rows.length} are in the right tray.` : `${right} of ${rows.length} are in the right tray. The reasons are above.`)
  })

  /* What the agents said */
  all('[data-reveal]').forEach((button) => {
    const block = button.closest('[data-case]')
    const answers = document.getElementById(button.getAttribute('aria-controls'))
    button.addEventListener('click', () => {
      const open = answers.hidden
      button.setAttribute('aria-expanded', String(open))
      find('span', button).textContent = open ? 'Hide What the Agents Said' : 'Show What the Agents Said'
      block.toggleAttribute('data-open', open)
      const stamp = find('[data-stamp]', block)
      if (open) {
        show(answers)
        show(stamp)
      } else {
        answers.hidden = true
        stamp.hidden = true
      }
    })
  })

  /* The decision on invoice D */
  const decisions = {
    approve: ['Approve', false, 'That pays $1,836.00 for goods that did not all arrive. Eight chairs, worth $220.00, are missing. The checker said PASS because it never saw the receiving note. You did. Try again.'],
    hold: ['Hold and ask', true, 'Good call. The invoice matches the order, but 32 of 40 chairs arrived. Hold the payment. Ask the loading dock whether the other eight have come, and ask the vendor for a delivery date or a $220.00 credit.'],
    reject: ['Reject', false, 'Not yet. The prices and the order number are right, so the vendor would not know what to fix. Eight chairs may still be on the way. Hold the payment and ask first.'],
  }

  all('[data-decide]').forEach((button) => {
    button.addEventListener('click', () => {
      const [name, right, words] = decisions[button.dataset.decide]
      all('[data-decide]').forEach((other) => other.setAttribute('aria-pressed', String(other === button)))
      const answer = find('[data-decided]')
      answer.dataset.right = right
      answer.hidden = false
      say(answer, words)
      const stamp = find('[data-papers-d] [data-stamp]')
      if (right) show(stamp)
      else stamp.hidden = true
      record.decision = name
      find('#log-decision').value = name
      find('#log-decision-fault').textContent = ''
      find('#log-decision').setAttribute('aria-invalid', 'false')
      writeRecord()
    })
  })

  /* The log */
  const log = find('#log')
  const faults = {
    date: 'Enter the date, with month, day and year.',
    decision: 'Choose what you decided.',
    name: 'Enter your name, so people know who decided.',
    reason: 'Write one sentence that says why.',
    version: 'Enter the version, for example 1.',
  }
  const today = new Date()
  log.elements.date.value = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((part) => String(part).padStart(2, '0')).join('-')

  function markField(field) {
    const empty = field.value.trim() === ''
    field.setAttribute('aria-invalid', String(empty))
    document.getElementById(`${field.id}-fault`).textContent = empty ? faults[field.name] : ''
    return !empty
  }

  log.addEventListener('input', ({ target }) => {
    if (target.getAttribute('aria-invalid') === 'true') markField(target)
  })

  log.addEventListener('submit', (event) => {
    event.preventDefault()
    const fields = [...log.elements].filter(({ name }) => name in faults)
    const wrong = fields.filter((field) => !markField(field))
    if (wrong.length > 0) {
      say(find('[data-logged]'), wrong.length === 1 ? 'One field still needs an answer.' : `${wrong.length} fields still need an answer.`)
      wrong[0].focus()
      return
    }
    const { date, decision, name, reason, version } = Object.fromEntries(new FormData(log))
    const day = new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
    const why = reason.trim().replace(/\s+/g, ' ')
    find('#log-line').textContent = `${day} | Invoice LS-2207, order PO-3142 | Instructions version ${version.trim()} | ${decision} | ${/[.!?]$/.test(why) ? why : `${why}.`} | ${name.trim()}`
    show(find('#slip'))
    say(find('[data-logged]'), decision === 'Hold and ask' ? 'Your log line is ready below.' : 'Your log line is ready below. Look at the receiving note once more before you keep that decision.')
    record.logged = true
    writeRecord()
  })

  /* Questions, and the end of the lesson */
  const passed = new Set()

  function writeRecord() {
    const lines = [
      `Questions: ${passed.size} of 3 right`,
      record.decision ? `Invoice D: ${record.decision}` : '<a href="#decide-title">Invoice D: decide what to do</a>',
      record.logged ? 'Log line: written' : '<a href="#log-title">Log line: write yours</a>',
    ]
    find('[data-record]').innerHTML = lines.map((line) => `<li>${line}</li>`).join('')
  }

  all('#quiz [data-ask]').forEach((fieldset) => {
    find('[data-check]', fieldset).addEventListener('click', () => {
      const id = fieldset.dataset.ask
      const chosen = find('input:checked', fieldset)
      if (!chosen) {
        giveAnswer(fieldset, false, 'Choose an answer first.')
        return
      }
      const right = chosen.value === fieldset.dataset.right
      giveAnswer(fieldset, right, replies.quiz[id][chosen.value])
      if (right) passed.add(id)
      else passed.delete(id)
      writeRecord()
      if (passed.size === 3 && find('#done').hidden) {
        show(find('#done'))
        say(find('[data-finished]'), 'Lesson complete. All three answers are right. Your record is below the questions.')
      }
    })
  })
  find('#quiz').addEventListener('submit', (event) => event.preventDefault())
  writeRecord()

  /* The line above each part is drawn when the part comes into view. */
  const parts = all('.part')
  const watcher = new IntersectionObserver((entries) => {
    entries.filter(({ isIntersecting }) => isIntersecting).forEach(({ target }) => {
      target.dataset.line = 'drawn'
      watcher.unobserve(target)
    })
  }, { rootMargin: '0px 0px -18% 0px' })
  parts.forEach((part) => {
    part.dataset.line = ''
    watcher.observe(part)
  })
})()
