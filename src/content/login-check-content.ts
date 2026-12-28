import type { EndingSignIn, FileFault } from '../lib/login-history'

export const loginCheckContent = {
  another: 'Choose Another File',
  choose: 'Choose the File',
  drop: 'Or drop it anywhere on this page.',
  example: { file: 'login-history.csv', label: 'Try an Example File' },
  faults: {
    columns:
      'This file does not have the columns of a Login History download. In Setup, open Login History and choose All Logins.',
    empty: 'This file is empty. Download it again from Login History in Setup.',
    packed: 'This is a ZIP or Excel file. Choose the CSV file inside it, or save the sheet as CSV.',
    unread: 'This file could not be read. Download it again as a CSV file and choose that one.',
  } satisfies Record<FileFault, string>,
  formats: 'CSV or GZIP, the way Salesforce gives it to you.',
  how: { label: 'How to Get the File', target: '#get-the-file' },
  privacy: 'The file stays in this browser. Nothing is uploaded.',
  title: 'Your Login History File',
} as const

export const signInNames: Record<EndingSignIn, string> = {
  oauth: 'OAuth username-password',
  soap: 'SOAP login()',
}

export const signInEnds: Record<EndingSignIn, string> = {
  oauth: 'February 20, 2027',
  soap: 'June 2027, with the Summer ’27 upgrade',
}
