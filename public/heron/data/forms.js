/* Eight staff forms with their fields and their first version of steps.
   when: the step is taken only if the answer says so. No "when" means always.
   short: the name of an answer that can steer the route. tag: its name above a field, if that is another one. says: the same in words.
   remind, backup: working days until the reminder, and until the backup gets it too. */
(function (D) {
  'use strict';
  const units = Object.values(D.units);

  D.forms = [
    {
      id: 'equipment',
      name: 'Equipment',
      about: 'Laptops, headsets, furniture and other things that stay with the school.',
      title: a => a.item,
      figure: 'cost',
      fields: [
        { id: 'item', type: 'text',  label: 'What Do You Need?', example: 'Twelve Headsets for Reading Groups' },
        { id: 'cost', type: 'money', label: 'What Does It Cost in Total?', short: 'Cost', example: 1850 },
        { id: 'why',  type: 'long',  label: 'What Is It For?', example: 'Two groups read aloud at the same time. The headsets we have pick up the whole room.' },
        { id: 'by',   type: 'date',  label: 'When Do You Need It?', example: 15 }
      ],
      steps: [
        { list: 'manager',   why: 'The manager of the unit decides on every equipment request.', remind: 3, backup: 5 },
        { list: 'executive', when: { field: 'cost', above: 2500 }, remind: 3, backup: 5 }
      ],
      copy: ['joy']
    },
    {
      id: 'travel',
      name: 'Conference and Travel',
      about: 'Conferences, training and trips for the school.',
      title: a => `${a.event}, ${a.place}`,
      figure: 'cost',
      fields: [
        { id: 'event', type: 'text',  label: 'Which Conference or Trip?', example: 'Spring Science Workshop' },
        { id: 'place', type: 'text',  label: 'Where Is It?', example: 'Charleston' },
        { id: 'first', type: 'date',  label: 'First Day', example: 30, pair: true },
        { id: 'last',  type: 'date',  label: 'Last Day', example: 31, pair: true, notBefore: 'first' },
        { id: 'cost',  type: 'money', label: 'What Does the Whole Trip Cost?', short: 'Cost', example: 960 },
        { id: 'why',   type: 'long',  label: 'What Does the School Get From It?', example: 'Two days on lab work for online classes. I will share the lesson plans with the team.' }
      ],
      steps: [
        { list: 'travel', need: 2, why: 'Every trip goes to the travel group.', remind: 3, backup: 5 },
        { list: 'executive', when: { field: 'cost', above: 4000 }, remind: 3, backup: 5 }
      ],
      copy: ['joy']
    },
    {
      id: 'location',
      name: 'Change in Work Location',
      about: 'Move to another site, or work from another state for a while.',
      title: a => `Move to ${a.to}`,
      fields: [
        { id: 'from',  type: 'choice', label: 'Where Do You Work Now?', short: 'Current Site', options: units, example: units[0] },
        { id: 'to',    type: 'choice', label: 'Where Do You Want to Work?', short: 'New Site', options: units.concat('Another State'), example: units[1] },
        { id: 'first', type: 'date',   label: 'From Which Day?', example: 25 },
        { id: 'span',  type: 'choice', label: 'For How Long?', short: 'Duration', options: ['Up to 10 Working Days', 'One Semester', 'For Good'], example: 'One Semester' },
        { id: 'why',   type: 'long',   label: 'Why?', example: 'I will teach two groups in the learning lab in spring and live ten minutes away.' }
      ],
      steps: [
        { list: 'manager', why: 'The manager of the unit decides on every move.', remind: 3, backup: 5 },
        { list: 'hr', why: 'HR keeps the record of work locations.', remind: 3, backup: 5 }
      ]
    },
    {
      id: 'blackout',
      name: 'Blackout and Critical Time Off',
      about: 'Days off at a time when time off is closed.',
      title: (a, say) => `Time Off, ${say.span(a.first, a.last)}`,
      figure: (a, say) => say.dayCount(a.first, a.last),
      fields: [
        { id: 'first', type: 'date', label: 'First Day Off', example: 12, pair: true },
        { id: 'last',  type: 'date', label: 'Last Day Off', example: 13, pair: true, notBefore: 'first' },
        { id: 'why',   type: 'long', label: 'Why Can It Not Wait?', example: 'My father has an operation and I drive him there and back.' },
        { id: 'cover', type: 'text', label: 'Who Covers for You?', example: 'Grace Okafor takes both classes.' }
      ],
      steps: [
        { list: 'manager', why: 'The manager of the unit checks who covers.', remind: 2, backup: 4 },
        { list: 'hr', why: 'HR decides on every exception from the blackout dates.', remind: 2, backup: 4 }
      ]
    },
    {
      id: 'comp',
      name: 'Comp Time',
      about: 'Hours you worked at an evening or weekend event.',
      title: a => a.what,
      figure: 'hours',
      fields: [
        { id: 'what',  type: 'text',   label: 'What Did You Do?', example: 'Family Evening at the Learning Lab' },
        { id: 'day',   type: 'date',   label: 'On Which Day?', example: -3 },
        { id: 'hours', type: 'number', label: 'How Many Hours?', short: 'Time', tag: 'Hours', unit: ['hour', 'hours'], max: 24, example: 4 },
        { id: 'use',   type: 'date',   label: 'When Do You Want to Take It?', example: 14 }
      ],
      steps: [
        { list: 'manager', why: 'The manager of the unit agreed on the hours.', remind: 3, backup: 5 },
        { list: 'hr', when: { field: 'hours', above: 8 }, remind: 3, backup: 5 }
      ]
    },
    {
      id: 'outside',
      name: 'Outside Employment',
      about: 'A second job beside your work here.',
      title: a => `${a.work}, ${a.employer}`,
      figure: 'hours',
      fields: [
        { id: 'employer', type: 'text',   label: 'Who Is the Other Employer?', example: 'Riverside Community Theater' },
        { id: 'work',     type: 'text',   label: 'What Will You Do There?', example: 'Teaching a Drama Class' },
        { id: 'hours',    type: 'number', label: 'How Many Hours a Week?', short: 'Time', tag: 'Hours a Week', unit: ['hour a week', 'hours a week'], max: 60, example: 4 },
        { id: 'overlap',  type: 'choice', label: 'Does It Overlap With Your School Hours?', short: 'Overlap', options: ['No', 'Yes'], example: 'No',
          says: { ask: 'if the job overlaps:', Yes: 'the job overlaps with school hours', No: 'the job does not overlap with school hours' } },
        { id: 'first',    type: 'date',   label: 'From Which Day?', example: 20 }
      ],
      steps: [
        { list: 'manager', why: 'The manager of the unit checks the hours.', remind: 3, backup: 5 },
        { list: 'hr', why: 'HR checks for a conflict of interest.', remind: 3, backup: 5 },
        { list: 'executive', when: { field: 'overlap', is: 'Yes' }, remind: 3, backup: 5 }
      ]
    },
    {
      id: 'payment',
      name: 'Payment Request',
      about: 'Pay an invoice, or get back money you spent for the school.',
      title: a => `${a.what}, ${a.payee}`,
      figure: 'amount',
      fields: [
        { id: 'payee',  type: 'text',   label: 'Who Gets the Money?', example: 'Upstate Print Shop' },
        { id: 'amount', type: 'money',  label: 'How Much Is It?', short: 'Amount', example: 342.5 },
        { id: 'what',   type: 'text',   label: 'What Is It For?', example: 'Posters for the Open House' },
        { id: 'budget', type: 'choice', label: 'Which Budget Pays?', short: 'Budget', options: ['Classroom Supplies', 'Training', 'Events', 'Office'], example: 'Events' },
        { id: 'due',    type: 'date',   label: 'Pay It By', example: 10 }
      ],
      steps: [
        { list: 'manager', why: 'The manager of the unit owns the budget.', remind: 3, backup: 5 },
        { list: 'finance', why: 'Finance checks the invoice and pays it.', remind: 3, backup: 5 },
        { list: 'executive', when: { field: 'amount', above: 5000 }, remind: 3, backup: 5 }
      ]
    },
    {
      id: 'grievance',
      name: 'Grievance',
      about: 'Something at work went wrong and should be put right.',
      title: a => a.about,
      closed: ['hr'],
      words: { yes: 'Take It Up', did: 'took it up', done: 'Taken Up' },
      noDecline: true,
      fields: [
        { id: 'about', type: 'choice', label: 'What Is It About?', options: ['Working Hours', 'A Decision About Me', 'How I Was Treated', 'Something Else'], example: 'A Decision About Me' },
        { id: 'day',   type: 'date',   label: 'When Did It Happen?', example: -4 },
        { id: 'what',  type: 'long',   label: 'What Happened?', example: 'My schedule was changed without a talk, two days before the semester began.' },
        { id: 'wish',  type: 'long',   label: 'What Would Put It Right?', example: 'I would like my old schedule back, or a talk about why it changed.' }
      ],
      steps: [
        { list: 'hr', why: 'A grievance goes straight to HR. The manager is not part of it.', remind: 3, backup: 5 }
      ]
    }
  ];
})(window.DEMO);
