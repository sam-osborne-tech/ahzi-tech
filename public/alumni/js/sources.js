// Made-up sources, and made-up proposals of an AI model. The checks run in this browser.
export const proposals = [
  {
    id: 'title-ouma', email: 'brian.ouma@example.org', field: 'Job Title', column: 'title', value: 'County Health Officer',
    source: 'Alumni story form, sent in by the person', dated: '2026-03-03', kind: 'person',
    text: 'After the exchange I went back to the clinic for three years. Since 2024 I am the County Health Officer for Lakeside County, and our two vans now reach forty villages. Brian Otieno Ouma, Rural Health Exchange 2017, Kenya.',
    quote: 'Since 2024 I am the County Health Officer for Lakeside County',
  },
  {
    id: 'country-garba', email: 'halima.suleiman@example.org', field: 'Lives in', column: 'home', value: 'Ghana',
    source: 'Newsletter sign-up, filled in by the person', dated: '2026-03-16', kind: 'person',
    text: 'Name: Halima Suleiman Garba. Country: Ghana. Program: Rural Health Exchange 2023.',
    quote: 'Country: Ghana',
  },
  {
    id: 'field-tavares', email: 'ivone.tavares@example.org', field: 'Field of Work', column: 'field', value: 'Arts and Heritage',
    source: 'Program book, Cultural Heritage Exchange 2017, page 14', dated: '2017-09-24', kind: 'paper',
    text: 'Ivone Tavares Lopes, Cabo Verde, restores old tile work in town houses and trains young masons. Ivone hopes to meet conservators who work with volunteers.',
    quote: 'restores old tile work in town houses and trains young masons',
  },
  {
    id: 'org-puspitasari', email: 'dewi.puspitasari@example.org', field: 'Organization', column: 'org', value: 'Selaras City Library', before: 'City Library',
    source: 'Program book, Cultural Heritage Exchange 2022, page 9', dated: '2022-09-24', kind: 'paper',
    text: 'Dewi Puspitasari, Indonesia, leads the manuscript room of the Selaras City Library and writes a radio column on old letters.',
    quote: 'leads the manuscript room of the Selaras City Library',
  },
  {
    id: 'title-petrevski', email: 'goran.petrevski@example.org', field: 'Job Title', column: 'title', value: 'Deputy Mayor', before: 'Traffic Planner',
    source: 'Town council page, public', dated: '2026-11-20', kind: 'public',
    text: 'Goran Petrevski has been Deputy Mayor since 1998 and looks after the town archive. Office hours are on Tuesdays from nine to noon.',
    quote: 'Goran Petrevski has been Deputy Mayor since 1998',
  },
  {
    id: 'title-reis', email: 'caio.bittencourt@example.org', field: 'Job Title', column: 'title', value: 'Director of Rural Medicine',
    source: 'Program book, Rural Health Exchange 2018, page 6', dated: '2018-04-16', kind: 'paper',
    text: 'Caio Bittencourt Reis, Brazil, is a family physician who visits river villages by boat and trains local helpers in first aid.',
    quote: 'is Director of Rural Medicine and visits river villages by boat',
  },
];

// These people are never sent to the AI model.
export const leftAlone = [
  { email: 'nourhan.mostafa@example.org', reason: 'asked not to be named in publications' },
  { email: 'zainab.qureshi@example.org', reason: 'is marked “Do Not Look Up” by the program team' },
];
