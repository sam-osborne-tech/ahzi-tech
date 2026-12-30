// What the four pictures of the process show: one refund, taken from a sentence somebody
// says to a step that stops itself.
export const processContent = {
  hooks: {
    action: 'Send Refund',
    amount: '$186.00',
    approved: 'Approved by Priya',
    held: 'Held Until a Person Approves',
  },
  rules: [
    { keyword: 'When', text: 'a customer asks for money back' },
    { keyword: 'Then', text: 'the refund steps apply' },
    { keyword: 'But', text: 'a chargeback goes to finance' },
  ],
  skills: [
    'Open the order',
    'Compare the delivery date',
    'Check what was paid',
    'Draft the refund and the reply',
  ],
  walk: {
    answer: 'Somebody checks the order and decides if it qualifies.',
    questions: ['Who decides?', 'What if it is older than 30 days?', 'And a gift card?'],
  },
} as const
