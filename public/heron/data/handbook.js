/* A made-up staff handbook: twelve short policies.
   text:  the sentences of a section. An answer quotes one of them word for word.
   also:  other words people use for the same thing. They help the search and are never shown.
   fact:  the point a section settles. Two policies with the same fact and another value disagree. */
(function (D) {
  'use strict';

  D.handbook = [
    {
      id: 'hours', title: 'Working Hours', owner: 'priya', since: '2026-08-03',
      sections: [
        { title: 'Core Hours', text: [
            'All staff are online in the core hours, from 9:00 AM to 3:00 PM on every school day.',
            'You plan the rest of your eight hours with your manager.' ],
          also: 'schedule start finish begin end time available online day long leave early friday' },
        { title: 'Breaks', text: [
            'Take a lunch break of at least 30 minutes after five hours of work.' ],
          also: 'pause rest' },
        { title: 'Calling In Sick', text: [
            'If you cannot work, tell your manager before 7:30 AM.',
            'After three sick days in a row, send a doctor’s note to HR.' ],
          also: 'ill absent absence unwell call report medical certificate' },
        { title: 'Closing for Weather', text: [
            'When a learning lab closes for weather, its staff work from home that day.',
            'The unit manager sends a message by 6:00 AM.' ],
          also: 'snow storm hurricane ice closed closure' },
        { title: 'Pay Days', text: [
            'Everyone is paid on the 15th and on the last working day of the month.',
            'Hourly staff send their time sheet by noon on Friday.' ],
          also: 'salary paycheck payroll wage timesheet' }
      ]
    },
    {
      id: 'timeoff', title: 'Time Off and Blackout Dates', owner: 'priya', since: '2026-08-03',
      sections: [
        { title: 'Paid Time Off', text: [
            'Full-time staff get 12 days of paid time off each school year.',
            'Ask for time off at least 10 working days ahead.',
            'Paid time off does not carry over to the next school year.' ],
          also: 'vacation holiday leave request personal day unused' },
        { title: 'Sick Days', text: [
            'You get 10 sick days each school year.',
            'Sick days you do not use carry over, up to 30 in total.' ],
          also: 'ill illness unused sick leave' },
        { title: 'Blackout Dates', text: [
            'Blackout dates are the first two weeks of school, the state testing weeks and the last week of each semester.' ],
          also: 'closed period when critical no time off' },
        { title: 'Critical Time Off', text: [
            'If you must be away on a blackout date, send the Blackout and Critical Time Off form.',
            'Your manager and HR both decide within three working days.' ],
          also: 'emergency urgent exception wedding surgery' },
        { title: 'Family Loss and Jury Duty', text: [
            'You get up to five paid days after a death in your family.',
            'Jury duty is paid and does not use up your time off.' ],
          also: 'funeral bereavement died grief court juror summons leave' }
      ]
    },
    {
      id: 'comp', title: 'Comp Time', owner: 'priya', since: '2026-08-03',
      sections: [
        { title: 'Who Earns It', text: [
            'You earn comp time, hour for hour, when your manager asks you to work an evening or weekend event.' ],
          also: 'overtime extra compensatory saturday sunday night open house get paid' },
        { title: 'Agree First', text: [
            'Agree on the hours with your manager before the event.',
            'Hours without that agreement do not count.' ],
          also: 'approval in advance ask before request' },
        { title: 'Using It', text: [
            'Use comp time within 90 days.',
            'Comp time is never paid out in money.' ],
          also: 'expire expiration deadline cash long' }
      ]
    },
    {
      id: 'location', title: 'Work Location', owner: 'priya', since: '2026-08-03',
      sections: [
        { title: 'Working From Home', text: [
            'Staff of the virtual school work from home in South Carolina.',
            'Learning lab staff may work from home up to two days a month if their manager agrees.' ],
          also: 'remote telework telecommute house' },
        { title: 'Working From Another State', text: [
            'You may work from another state for up to 10 working days a year.',
            'Send the Change in Work Location form first, because tax rules change with the state.' ],
          also: 'georgia north carolina florida travel temporary move out-of-state remote' },
        { title: 'Working From Another Country', text: [
            'You may not work from outside the United States, because student information must stay in the country.' ],
          also: 'abroad overseas foreign mexico canada europe international' },
        { title: 'Moving to Another Site', text: [
            'A lasting move to another site starts with the next semester.',
            'Your manager and HR both approve it.' ],
          also: 'transfer relocate change campus greenville columbia headquarters' }
      ]
    },
    {
      id: 'travel', title: 'Conference and Travel', owner: 'joy', since: '2026-08-17',
      sections: [
        { title: 'Before You Book', text: [
            'Send the Conference and Travel form at least 15 working days before the trip.',
            'Two of the three people in the travel group have to approve it.',
            'Do not book anything before the trip is approved.' ],
          also: 'approval advance notice training workshop register request flight ticket ahead another state' },
        { title: 'What the School Pays', text: [
            'The school pays the conference fee, the cheapest direct ticket and a hotel up to $180 a night.' ],
          also: 'flight airfare plane train lodging room registration cost cover limit' },
        { title: 'Meals', fact: 'meals', value: '$45 a day', text: [
            'Meals on a trip are paid up to $45 a day.',
            'Alcohol is never paid.' ],
          also: 'spend conference daily rate allowance' },
        { title: 'Driving Your Own Car', text: [
            'Driving your own car is paid at the federal mileage rate.',
            'Write down the start, the end and the miles.' ],
          also: 'gas fuel vehicle mile rent rental' },
        { title: 'After the Trip', text: [
            'Within 10 working days, send your receipts and half a page on what you learned.' ],
          also: 'report write return back deadline' }
      ]
    },
    {
      id: 'payments', title: 'Payments and Reimbursement', owner: 'joy', since: '2025-08-04',
      sections: [
        { title: 'Getting Your Money Back', text: [
            'Send a Payment Request within 30 days of the purchase and add the receipt.' ],
          also: 'reimburse expense claim deadline own card bought send receipt limit' },
        { title: 'Meals', fact: 'meals', value: '$60 a day', text: [
            'When you travel for the school, you get back up to $60 a day for meals.' ],
          also: 'spend conference trip daily rate allowance' },
        { title: 'Without a Receipt', text: [
            'Without a receipt, you get back at most $25.' ],
          also: 'lost missing' },
        { title: 'What Is Not Paid', text: [
            'Gift cards, fines and personal subscriptions are not paid back.' ],
          also: 'buy present never excluded' },
        { title: 'When the Money Comes', text: [
            'Approved payments reach your account within 10 working days.' ],
          also: 'long wait bank deposit receive arrive money back reimbursed' }
      ]
    },
    {
      id: 'equipment', title: 'Equipment and Purchases', owner: 'joy', since: '2026-08-17',
      sections: [
        { title: 'Who Approves', text: [
            'Your manager approves every purchase.',
            'Above the limit in the form, the Executive Director approves it as well.' ],
          also: 'buy order expensive amount ask new laptop laptop chair book books spend' },
        { title: 'Quotes', text: [
            'Add two written quotes for any single item above $1,000.' ],
          also: 'offer price vendor bid compare' },
        { title: 'What Belongs to the School', text: [
            'Equipment belongs to the school.',
            'Give it back within five working days after your last day.' ],
          also: 'return keep home leave quit resign laptop headset ownership' },
        { title: 'Lost, Stolen or Broken', text: [
            'Report a lost or stolen laptop to the technology team within one hour, so that it can be locked.',
            'Report broken equipment on the same day.' ],
          also: 'theft missing damaged repair crash phone coffee water' }
      ]
    },
    {
      id: 'outside', title: 'Outside Employment', owner: 'priya', since: '2026-08-03',
      sections: [
        { title: 'Ask First', text: [
            'Send the Outside Employment form before you start a second job.',
            'Your manager and HR both approve it.' ],
          also: 'second job other work side business part-time weekend approval' },
        { title: 'Limits', text: [
            'A second job may take up to 15 hours a week during the school year.',
            'A second job may not overlap with your school hours or use a school laptop or other equipment.' ],
          also: 'other side conflict summer laptop' },
        { title: 'Tutoring', text: [
            'You may not tutor your own students for pay.',
            'You may tutor other students outside your school hours.' ],
          also: 'private lesson teach coach side' },
        { title: 'Every Year', text: [
            'An approval for a second job holds for one school year.' ],
          also: 'renew expire long again valid' }
      ]
    },
    {
      id: 'grievances', title: 'Grievances', owner: 'priya', since: '2026-08-03',
      sections: [
        { title: 'Talk First', text: [
            'Talk to your manager first if you can.',
            'If the grievance is about your manager, go straight to HR.' ],
          also: 'problem conflict dispute boss unfair grievance about manager' },
        { title: 'Sending a Grievance', text: [
            'Send the Grievance form within 30 days of the event.' ],
          also: 'send start deadline long harassment harassed bullying bullied discrimination coworker colleague report' },
        { title: 'Who Can Read It', text: [
            'Only the HR approver and the named backup can open a grievance.',
            'Your manager and the administrators cannot open it.' ],
          also: 'see confidential private secret access view know manager find out' },
        { title: 'The Answer', text: [
            'HR answers a grievance in writing within 10 working days.',
            'If you disagree, appeal to the Executive Director within five working days.' ],
          also: 'reply response decision long take' },
        { title: 'No Payback', text: [
            'Nobody may punish you for a grievance that you sent in good faith.' ],
          also: 'retaliation retaliate file send trouble protect consequence' }
      ]
    },
    {
      id: 'students', title: 'Student Information', owner: 'owen', since: '2026-07-20',
      sections: [
        { title: 'What Is Private', text: [
            'Names, grades, health details and addresses of students are private.' ],
          also: 'confidential ferpa record data' },
        { title: 'Sharing', text: [
            'Share student information only with staff who need it for their work.',
            'Never send student information to a personal email address.' ],
          also: 'gmail forward give parent colleague data record' },
        { title: 'Photos', text: [
            'Take photos of students only when the family has signed the photo permission.' ],
          also: 'picture video film record camera image post consent class instagram' },
        { title: 'When Something Goes Wrong', text: [
            'If student information reaches the wrong person, tell the privacy lead within one hour.' ],
          also: 'breach leak mistake accident sent email emailed parent incident report data' }
      ]
    },
    {
      id: 'computers', title: 'Computers and Accounts', owner: 'andre', since: '2026-07-20',
      sections: [
        { title: 'Passwords', text: [
            'Never share your password, not even with the technology team.',
            'Use two-step sign-in on every school account.' ],
          also: 'login verification authentication give tell' },
        { title: 'Private Use', text: [
            'You may use a school laptop for private matters in small amounts.',
            'Family members may not use a school laptop.' ],
          also: 'personal own home borrow' },
        { title: 'New Software', text: [
            'Ask the technology team before you install software or sign up for an online tool.' ],
          also: 'app download program subscription license install' },
        { title: 'AI Tools', text: [
            'Use only the AI tools on the approved list.',
            'Never enter the name of a student or a colleague.' ],
          also: 'lessons essay generate' },
        { title: 'Social Media', text: [
            'Do not connect with current students on social media.',
            'Speak to reporters or for the school only when the Executive Director has asked you to.' ],
          also: 'facebook instagram tiktok friend follow post press newspaper reporter journalist interview talk' }
      ]
    },
    {
      id: 'managers', title: 'Performance and Pay, for Managers', owner: 'priya', since: '2026-08-03', managersOnly: true,
      sections: [
        { title: 'One-Time Stipends', text: [
            'A manager may propose a one-time stipend of up to $750 for extra duties.',
            'A larger stipend goes to the Executive Director.' ],
          also: 'bonus extra pay big high limit' },
        { title: 'Raises', text: [
            'Raises take effect on July 1.',
            'Send your proposals for raises to HR by April 15.' ],
          also: 'raise salary increase pay more promotion ask team' },
        { title: 'When Work Falls Short', text: [
            'Talk within five working days, write down what you agreed and send a copy to HR.' ],
          also: 'poor performance weak underperform improvement plan warning' },
        { title: 'Ending Employment', text: [
            'Only HR and the Executive Director together may end employment.' ],
          also: 'fire dismiss terminate termination let go lay off' }
      ]
    }
  ];

  /* Words that mean the same. The first one stands for the group. */
  D.sameWords = [
    ['meal', 'food', 'lunch money', 'reimbursed for lunch', 'pay for lunch', 'pay for my lunch', 'paid for lunch', 'lunch on a trip', 'dinner', 'breakfast', 'eat', 'eating', 'restaurant', 'per diem', 'snack'],
    ['lunch break', 'lunch', 'lunchtime'],
    ['trip', 'travel', 'traveling', 'business trip'],
    ['time off', 'vacation', 'pto', 'holiday', 'annual leave', 'days off', 'day off', 'leave of absence'],
    ['sick day', 'sick leave', 'sick time', 'sick days'],
    ['comp time', 'compensatory time', 'extra hours'],
    ['reimburse', 'reimbursement', 'reimbursed', 'money back', 'get back', 'got back', 'paid back', 'refund', 'expense', 'claim'],
    ['second job', 'side job', 'other job', 'another job', 'outside employment', 'outside job', 'side gig', 'side hustle', 'part-time job', 'moonlight', 'moonlighting'],
    ['work from home', 'working from home', 'home office', 'wfh', 'remotely', 'remote', 'telework'],
    ['another state', 'other state', 'different state', 'out of state', 'out-of-state'],
    ['another country', 'other country', 'different country', 'outside the united states', 'abroad', 'overseas', 'foreign country'],
    ['new laptop', 'new computer', 'new equipment', 'new chair', 'new desk', 'another laptop', 'better laptop'],
    ['laptop', 'computer', 'notebook', 'chromebook', 'macbook'],
    ['photo', 'picture', 'photograph'],
    ['lost', 'lose', 'losing', 'misplaced'],
    ['stolen', 'stole', 'steal', 'theft'],
    ['broken', 'break', 'broke', 'damaged', 'damage', 'not working', 'does not work', 'doesnt work', 'stopped working', 'cracked', 'spilled'],
    ['purchase', 'buy', 'buying', 'bought', 'order', 'ordering'],
    ['equipment', 'supplies', 'headset', 'furniture', 'monitor', 'device', 'chair', 'desk', 'printer', 'projector'],
    ['grievance', 'complaint', 'complain', 'complaining'],
    ['punish', 'punished', 'retaliate', 'retaliation', 'be fired', 'get fired', 'lose my job', 'get in trouble'],
    ['manager', 'boss', 'supervisor', 'principal'],
    ['approve', 'approval', 'approves', 'sign off', 'signs off', 'decide', 'decides', 'decided', 'permission'],
    ['receipt', 'invoice', 'proof of purchase'],
    ['after the trip', 'after trip', 'after a trip', 'back from a trip', 'after my trip', 'after the conference'],
    ['ahead', 'in advance', 'advance notice', 'notice', 'beforehand'],
    ['hotel', 'lodging', 'motel', 'airbnb'],
    ['ticket', 'flight', 'airfare', 'plane'],
    ['mileage', 'mile', 'gas', 'fuel'],
    ['password', 'passcode'],
    ['software', 'app', 'apps', 'program'],
    ['ai tool', 'ai tools', 'ai', 'chatgpt', 'chatbot', 'gemini', 'copilot', 'artificial intelligence'],
    ['social media', 'facebook', 'instagram', 'tiktok', 'twitter'],
    ['tutor', 'tutoring', 'private lessons'],
    ['stipend', 'bonus'],
    ['raise', 'raises', 'pay increase', 'salary increase', 'pay raise', 'more pay', 'promotion'],
    ['end employment', 'ending employment', 'fire', 'fired', 'firing', 'terminate', 'dismiss', 'let go'],
    ['student information', 'student data', 'student records', 'student record', 'student names', 'student grades'],
    ['conference', 'workshop', 'training', 'convention'],
    ['weather', 'snow', 'storm', 'hurricane', 'snow day', 'ice'],
    ['pay day', 'payday', 'paycheck', 'get paid', 'i be paid', 'we be paid', 'am i paid', 'are we paid', 'salary', 'paid when', 'pay days'],
    ['death', 'die', 'died', 'dies', 'funeral', 'bereavement', 'passed away'],
    ['family', 'family member', 'kid', 'child', 'children', 'son', 'daughter', 'husband', 'wife', 'spouse', 'partner', 'father', 'mother', 'dad', 'mom', 'parent', 'brother', 'sister', 'grandmother', 'grandfather'],
    ['alcohol', 'wine', 'beer', 'drink', 'drinks'],
    ['doctor', 'medical'],
    ['hour', 'hours'],
    ['send', 'sending', 'sent', 'submit', 'submitting', 'hand in', 'turn in', 'file', 'filing'],
    ['leave early', 'leave work early', 'go home early', 'finish early'],
    ['carry over', 'roll over', 'rollover', 'carry forward'],
    ['form', 'forms', 'request form'],
    ['two-step sign-in', 'two-factor', '2fa', 'mfa', 'two-step verification']
  ];

  /* Questions to start with. */
  D.samples = [
    'How much can I spend on meals when I travel?',
    'How many sick days do I get?',
    'Can I work from another state for a week?',
    'What do I do if I lose my laptop?',
    'Who can read a grievance?',
    'How big can a one-time stipend be?',
    'Can I bring my dog to the learning lab?'
  ];
})(window.DEMO);
