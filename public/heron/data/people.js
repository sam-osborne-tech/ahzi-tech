/* Everyone here is made up. */
window.DEMO = {
  units: {
    virtual: 'Virtual School',
    greenville: 'Learning Lab, Greenville',
    columbia: 'Learning Lab, Columbia',
    hq: 'Headquarters'
  },

  /* manages: may open the policy that is for managers only. */
  people: {
    nora:  { name: 'Nora Ellison',   job: 'Teacher',            unit: 'virtual' },
    caleb: { name: 'Caleb Brooks',   job: 'Manager',            unit: 'virtual',    manages: true },
    priya: { name: 'Priya Raman',    job: 'HR Approver',        unit: 'hq',         manages: true },
    renee: { name: 'Renee Caldwell', job: 'Executive Director', unit: 'hq',         manages: true },
    owen:  { name: 'Owen Hadley',    job: 'Administrator',      unit: 'hq',         admin: true },

    luis:  { name: 'Luis Romero',    job: 'Deputy Manager',     unit: 'virtual',    manages: true },
    tessa: { name: 'Tessa Grant',    job: 'HR Specialist',      unit: 'hq',         manages: true },
    helen: { name: 'Helen Park',     job: 'Deputy Director',    unit: 'hq',         manages: true },
    joy:   { name: 'Joy Abara',      job: 'Finance Manager',    unit: 'hq',         manages: true },
    marta: { name: 'Marta Quinn',    job: 'Manager',            unit: 'greenville', manages: true },
    dev:   { name: 'Dev Shah',       job: 'Manager',            unit: 'columbia',   manages: true },
    sofia: { name: 'Sofia Lind',     job: 'Operations Lead',    unit: 'hq',         manages: true },
    andre: { name: 'Andre Fields',   job: 'Technology Lead',    unit: 'hq',         manages: true },

    theo:  { name: 'Theo Lambert',   job: 'Teacher',            unit: 'virtual' },
    grace: { name: 'Grace Okafor',   job: 'Teacher',            unit: 'virtual' },
    ruth:  { name: 'Ruth Keller',    job: 'Teacher',            unit: 'virtual' },
    elena: { name: 'Elena Duarte',   job: 'Counselor',          unit: 'virtual' },
    ben:   { name: 'Ben Sutton',     job: 'Learning Coach',     unit: 'greenville' },
    noah:  { name: 'Noah Pruitt',    job: 'Learning Coach',     unit: 'greenville' },
    mia:   { name: 'Mia Torres',     job: 'Office Coordinator', unit: 'columbia' }
  },

  /* The five a visitor chooses from, and what each of them can do here. */
  cast: [
    { id: 'nora',  does: 'Sends requests, follows them and asks policy questions.' },
    { id: 'caleb', does: 'Decides for the Virtual School.' },
    { id: 'priya', does: 'Decides on HR forms. One of two people who can open a grievance.' },
    { id: 'renee', does: 'Decides on high amounts.' },
    { id: 'owen',  does: 'Changes forms, limits and approvers. Sees what is waiting, and where.' }
  ],
  others: ['luis', 'tessa', 'helen', 'joy', 'marta', 'dev', 'sofia', 'andre'],

  /* The person who gets a policy question that the handbook cannot settle. */
  keeper: 'owen',

  /* A step names a list, not a person. An administrator changes the names here. */
  lists: {
    manager: {
      name: 'Manager of the Unit',
      units: {
        virtual:    { who: 'caleb', backup: 'luis' },
        greenville: { who: 'marta', backup: 'caleb' },
        columbia:   { who: 'dev',   backup: 'marta' },
        hq:         { who: 'sofia', backup: 'helen' }
      }
    },
    hr:         { name: 'HR Approver',        who: 'priya', backup: 'tessa', fromGroup: true },
    executive:  { name: 'Executive Director', who: 'renee', backup: 'helen' },
    finance:    { name: 'Finance',            who: 'joy',   backup: 'sofia' },
    technology: { name: 'Technology',         who: 'andre', backup: 'sofia' },
    travel:     { name: 'Travel Group',       group: ['caleb', 'priya', 'joy'], need: 2 }
  }
};
