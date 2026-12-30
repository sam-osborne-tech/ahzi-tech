// Everything in this file is invented by Ahzi: people, districts, files, dates.
// The four kindergarten bundles use the grouping that the buyer published as a sample; their words are ours.
const EXAMPLES = {
  roles: {
    educator: { name: 'Authorized MECC Educator', who: 'Ana Whitfield' },
    manager: { name: 'SSM Content Manager', who: 'Rowan Pike' },
    admin: { name: 'SSM System Administrator', who: 'Jordan Hale' },
    support: { name: 'Technical Support Administrator', who: 'Casey Lund' }
  },
  parent: { 'MT.K.RFO.1.b': 'MT.K.RFO.1.c', 'MT.K.RFO.1.a': 'MT.K.RFO.1.c', 'MT.K.RFO.2.c': 'MT.K.RFO.2.b', 'MT.K.RFO.2.a': 'MT.K.RFO.2.b', 'MT.K.RFO.3.b': 'MT.K.RFO.3.c', 'MT.4.RC.1': 'MT.4.RC.3', 'MT.7.W.4': 'MT.7.W.1' },
  leads: ['MT.K.RFO.1.c', 'MT.K.RFO.2.b', 'MT.K.RFO.3.a', 'MT.K.RFO.3.c', 'MT.4.RC.3', 'MT.7.W.1'],
  plan: { 'MT.K.RFO.1.c': ['Q1'], 'MT.K.RFO.2.b': ['Q1', 'Q2'], 'MT.K.RFO.3.a': ['Q1', 'Q2'], 'MT.K.RFO.3.c': ['Q2', 'Q3'], 'MT.4.RC.3': ['Q2'], 'MT.7.W.1': ['Q3'] },
  hqim: { 'MT.K.RFO.1.c': 'Example reading series, unit 1', 'MT.K.RFO.2.b': 'Example reading series, units 1 and 2', 'MT.7.W.1': 'Example writing course, unit 4' },
  scale: {
    'MT.K.RFO.1.c': ['Shows a classmate where the parts of a book are, and finds the author’s name.', 'Finds the cover, the title and the title page alone.', 'Finds the cover and the title with a hint.', 'Holds the book the right way up.'],
    'MT.K.RFO.2.b': ['Blends four sounds into a word.', 'Blends three sounds into a word, at once.', 'Blends three sounds after hearing them twice.', 'Blends two sounds with help.'],
    'MT.K.RFO.3.a': ['Names and writes every letter.', 'Names every consonant and says its sound.', 'Knows most consonants.', 'Knows the letters of the own name.'],
    'MT.K.RFO.3.c': ['Hears and writes the short vowel in a new word.', 'Matches all five vowels to their short sounds.', 'Matches three of the five.', 'Points to a vowel when it is named.']
  },
  files: [
    { id: 'e1', code: 'MT.K.RFO.1.c', title: 'Parts of a Book: a 20-Minute Lesson', kind: 'Lesson', type: 'Word', file: 'files/print-concepts-lesson.docx', pics: ['previews/print-concepts-lesson-1.png'], date: '2026-11-12', by: 'Rowan Pike', note: 'Whole class, one picture book.', tags: ['whole class'] },
    { id: 'e2', code: 'MT.K.RFO.1.c', title: 'Print Concepts Check', kind: 'Assessment', type: 'PDF', file: 'files/print-concepts-check.pdf', pics: ['previews/print-concepts-check-1.png'], date: '2026-12-02', by: 'Rowan Pike', note: 'Five minutes with one child.', tags: ['one to one'], older: [{ date: '2026-09-03', until: '2026-12-02', title: 'Print Concepts Check', type: 'PDF', file: 'files/print-concepts-check-1.pdf', pics: ['previews/print-concepts-check-1-1.png'] }] },
    { id: 'e3', code: 'MT.K.RFO.1.c', title: 'Class Record, No Names', kind: 'Assessment', type: 'Excel', file: 'files/print-concepts-record.xlsx', pics: ['previews/print-concepts-record-1.png'], date: '2026-11-12', by: 'Rowan Pike', note: 'Seat numbers only.', tags: [] },
    { id: 'e4', code: 'MT.K.RFO.1.b', title: 'Parts of a Book, Slides', kind: 'Lesson', type: 'PowerPoint', file: 'files/parts-of-a-book.pptx', pics: ['previews/parts-of-a-book-1.png', 'previews/parts-of-a-book-2.png', 'previews/parts-of-a-book-3.png'], date: '2026-11-12', by: 'Rowan Pike', note: 'Three slides.', tags: ['whole class'] },
    { id: 'e5', code: 'MT.K.RFO.2.b', title: 'Blend the Sounds', kind: 'Assessment', type: 'PDF', file: 'files/blend-the-sounds.pdf', pics: ['previews/blend-the-sounds-1.png'], date: '2026-10-20', by: 'Jordan Hale', note: 'The adult says the sounds, the child says the word.', tags: ['one to one'] },
    { id: 'e6', code: 'MT.K.RFO.2.b', title: 'Sound Games for Small Groups', kind: 'Lesson', type: 'Google Doc', date: '2026-10-21', by: 'Jordan Hale', note: 'An example of a linked Google Doc.', tags: ['small group'] },
    { id: 'e7', code: 'MT.K.RFO.3.a', title: 'Letter Names and Sounds', kind: 'Assessment', type: 'PDF', file: 'files/letter-names-check.pdf', pics: ['previews/letter-names-check-1.png'], date: '2026-10-28', by: 'Rowan Pike', note: 'Consonants only.', tags: ['one to one'] },
    { id: 'e8', code: 'MT.K.RFO.3.c', title: 'Short Vowel Cards', kind: 'Materials', type: 'Image', file: 'files/short-vowel-cards.png', pics: ['files/short-vowel-cards.png'], date: '2026-11-05', by: 'Rowan Pike', note: 'Five cards to print.', tags: ['small group'] },
    { id: 'e9', code: 'MT.4.RC.3', title: 'Theme Chart', kind: 'Materials', type: 'Word', file: 'files/theme-chart.docx', pics: ['previews/theme-chart-1.png'], date: '2026-11-30', by: 'Rowan Pike', note: 'One page for students to fill in.', tags: ['small group'] },
    { id: 'e10', code: 'MT.7.W.1', title: 'Argument Planner', kind: 'Materials', type: 'Word', file: 'files/argument-planner.docx', pics: ['previews/argument-planner-1.png'], date: '2026-12-08', by: 'Rowan Pike', note: 'From claim to counterclaim.', tags: ['whole class'] },
    { id: 'e11', code: 'SS.CG.4.4', title: 'Indian Education for All', kind: 'Materials', type: 'Web Link', link: 'https://opi.mt.gov/Academic-Outcomes/Indian-Education/Indian-Education-for-All', date: '2026-12-08', by: 'Jordan Hale', note: 'Page of the Montana Office of Public Instruction.', tags: ['background'] }
  ],
  oldFiles: [
    { code: 'RF.K.1.a', title: 'Left to Right, Page by Page', type: 'Word', date: '2022-09-14' },
    { code: 'RF.K.2.a', title: 'Rhyme Pairs', type: 'PDF', date: '2021-10-05' }
  ],
  districts: { 'larchvalley.example': 'Larch Valley Schools', 'ridgeline.example': 'Ridgeline District', 'prairiebell.example': 'Prairie Bell Schools', 'staff.example': 'Consortium Office' },
  members: [
    { name: 'Ana Whitfield', mail: 'ana.whitfield@larchvalley.example', role: 'educator', sign: 'Google', seen: '2026-12-29' },
    { name: 'Marcus Teel', mail: 'marcus.teel@larchvalley.example', role: 'educator', sign: 'Google', seen: '2026-12-22' },
    { name: 'Ines Corwin', mail: 'ines.corwin@ridgeline.example', role: 'educator', sign: 'Microsoft', seen: '2026-12-18' },
    { name: 'Dell Harmon', mail: 'dell.harmon@prairiebell.example', role: 'educator', sign: 'Google', seen: '2026-12-15' },
    { name: 'Rowan Pike', mail: 'rowan.pike@staff.example', role: 'manager', sign: 'Google', seen: '2026-12-30' },
    { name: 'Jordan Hale', mail: 'jordan.hale@staff.example', role: 'admin', sign: 'Google', seen: '2026-12-30' }
  ],
  log: [
    ['Dec 30, 8:12 AM', 'Rowan Pike', 'Signed in with Google'],
    ['Dec 29, 3:40 PM', 'Ana Whitfield', 'Downloaded Print Concepts Check'],
    ['Dec 29, 3:38 PM', 'Ana Whitfield', 'Signed in with Google'],
    ['Dec 29, 2:00 AM', 'The platform', 'Nightly backup finished and checked']
  ],
  // The state publishes the 2027 English language arts standards as a sheet and in Satchel. These entries differ.
  diff: [
    ['MT.2.RF.1', 'MT.2.RFO.1', 'Heading: decoding'], ['MT.2.RF.1.a', 'MT.2.RFO.1.a', ''], ['MT.2.RF.1.b', 'MT.2.RFO.1.b', ''], ['MT.2.RF.1.c', 'MT.2.RFO.1.c', ''],
    ['MT.2.RF.2', 'MT.2.RFO.2', 'Heading: encoding'], ['MT.2.RF.2.a', 'MT.2.RFO.2.a', ''], ['MT.2.RF.2.b', 'MT.2.RFO.2.b', ''], ['MT.2.RF.2.c', 'MT.2.RFO.2.c', ''], ['MT.2.RF.2.d', 'MT.2.RFO.2.d', ''],
    ['MT.7.W.1, used twice', 'MT.7.W', 'Heading: writing'], ['MT.8.W.1, used twice', 'MT.8.W', 'Heading: writing'], ['MT.11-12.W.1, used twice', 'MT.11-12.W', 'Heading: writing']
  ]
};
