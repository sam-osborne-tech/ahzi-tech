/* Made-up requests for the first day of the demonstration.
   at:   [working days ago, time]. In the answers, a number in a date field also counts working days from today.
   then: what the others did with it. The rules in rules.js replay these events in order. */
(function (D) {
  'use strict';

  D.seeds = [
    { id: 1019, form: 'comp', by: 'mia', at: [16, '8:31 AM'],
      answers: { what: 'Open House at the Learning Lab', day: -17, hours: 5, use: -6 },
      then: [ { by: 'dev', do: 'yes', at: [15, '8:05 AM'] } ] },

    { id: 1020, form: 'travel', by: 'elena', at: [16, '1:20 PM'],
      answers: { event: 'Counselors’ Day', place: 'Greenville', first: 4, last: 4, cost: 140, why: 'Two sessions on talking with families after a loss.' },
      then: [ { by: 'caleb', do: 'yes', at: [15, '8:10 AM'] }, { by: 'joy', do: 'yes', at: [15, '11:42 AM'] } ] },

    { id: 1021, form: 'equipment', by: 'nora', at: [15, '9:12 AM'],
      answers: { item: 'Document Camera with Stand', cost: 2900, why: 'I show handwriting and experiments live. The old camera fails every few minutes.', by: 5 },
      then: [
        { by: 'caleb', do: 'back', at: [14, '2:10 PM'], note: 'Please add the second quote. The handbook asks for two above $1,000.' },
        { by: 'nora', do: 'again', at: [14, '4:05 PM'], change: { why: 'I show handwriting and experiments live. The old camera fails every few minutes. Two quotes: $2,900 and $3,150.' } },
        { by: 'caleb', do: 'yes', at: [13, '8:26 AM'] },
        { by: 'renee', do: 'yes', at: [11, '11:20 AM'] } ] },

    { id: 1022, form: 'payment', by: 'grace', at: [14, '10:02 AM'],
      answers: { payee: 'Grace Okafor', amount: 86.4, what: 'Stamps for the Welcome Letters', budget: 'Office', due: -6 },
      then: [ { by: 'caleb', do: 'yes', at: [13, '8:31 AM'] }, { by: 'joy', do: 'yes', at: [12, '3:15 PM'] } ] },

    { id: 1023, form: 'location', by: 'noah', at: [12, '9:44 AM'],
      answers: { from: 'Learning Lab, Greenville', to: 'Learning Lab, Columbia', first: 12, span: 'For Good', why: 'My family moves to Columbia.' },
      then: [ { by: 'marta', do: 'yes', at: [11, '1:08 PM'] }, { by: 'priya', do: 'yes', at: [9, '10:33 AM'] } ] },

    { id: 1024, form: 'comp', by: 'nora', at: [11, '8:15 AM'],
      answers: { what: 'Science Night for Families', day: -12, hours: 4, use: -2 },
      then: [ { by: 'caleb', do: 'yes', at: [10, '9:50 AM'] } ] },

    { id: 1025, form: 'equipment', by: 'nora', at: [10, '2:47 PM'],
      answers: { item: 'A Second Monitor', cost: 219, why: 'I want to see my students and my slides at the same time.', by: 8 },
      then: [ { by: 'caleb', do: 'no', at: [9, '8:22 AM'], note: 'Andre Fields has two spare monitors. He sends you one this week, so we need not buy one.' } ] },

    { id: 1026, form: 'blackout', by: 'ruth', at: [9, '7:55 AM'],
      answers: { first: -5, last: -5, why: 'I have to be in court as a witness.', cover: 'Theo Lambert takes both groups.' },
      then: [ { by: 'caleb', do: 'yes', at: [9, '8:40 AM'] }, { by: 'priya', do: 'yes', at: [8, '9:12 AM'] } ] },

    { id: 1027, form: 'outside', by: 'theo', at: [9, '11:18 AM'],
      answers: { employer: 'Eastside Youth League', work: 'Coaching Soccer', hours: 6, overlap: 'No', first: 20 },
      then: [ { by: 'caleb', do: 'yes', at: [8, '8:14 AM'] }, { by: 'priya', do: 'yes', at: [7, '2:29 PM'] } ] },

    { id: 1028, form: 'outside', by: 'elena', at: [9, '2:06 PM'],
      answers: { employer: 'Parkside Family Center', work: 'Evening Counseling', hours: 5, overlap: 'Yes', first: 10 },
      then: [ { by: 'caleb', do: 'yes', at: [8, '8:18 AM'] }, { by: 'priya', do: 'yes', at: [7, '2:41 PM'] } ] },

    { id: 1029, form: 'outside', by: 'mia', at: [7, '12:40 PM'],
      answers: { employer: 'Lakeside Book Shop', work: 'Weekend Shifts', hours: 8, overlap: 'No', first: 15 },
      then: [ { by: 'dev', do: 'yes', at: [6, '9:21 AM'] } ] },

    { id: 1030, form: 'payment', by: 'noah', at: [6, '1:14 PM'],
      answers: { payee: 'Main Street Upholstery', amount: 1940, what: 'Repair of Twelve Chairs', budget: 'Office', due: 4 },
      then: [ { by: 'marta', do: 'yes', at: [5, '8:57 AM'] } ] },

    { id: 1031, form: 'payment', by: 'nora', at: [6, '3:32 PM'],
      answers: { payee: 'Foothills Lab Supply', amount: 186.2, what: 'Kits for the Science Week', budget: 'Training', due: 9 },
      then: [ { by: 'caleb', do: 'back', at: [5, '8:48 AM'], note: 'Training is for courses. Does this belong to Classroom Supplies?' } ] },

    { id: 1032, form: 'comp', by: 'noah', at: [5, '9:05 AM'],
      answers: { what: 'Evening Reading Club', day: -7, hours: 3, use: 9 }, then: [] },

    { id: 1033, form: 'equipment', by: 'ben', at: [5, '10:25 AM'],
      answers: { item: 'Standing Desks for the Reading Room', cost: 6400, why: 'Eight desks for students who cannot sit for a whole lesson. Two quotes: $6,400 and $7,120.', by: 25 },
      then: [ { by: 'marta', do: 'yes', at: [4, '9:36 AM'] } ] },

    { id: 1034, form: 'travel', by: 'dev', at: [4, '9:02 AM'],
      answers: { event: 'Online Learning Summit', place: 'Denver', first: 30, last: 33, cost: 4600, why: 'I speak on how a learning lab and a virtual school share teachers.' },
      then: [ { by: 'priya', do: 'yes', at: [3, '10:16 AM'] }, { by: 'caleb', do: 'yes', at: [2, '8:33 AM'] } ] },

    { id: 1035, form: 'payment', by: 'theo', at: [3, '2:11 PM'],
      answers: { payee: 'Upstate Print Shop', amount: 230, what: 'Poster Paper', budget: 'Classroom Supplies', due: 6 },
      then: [ { by: 'caleb', do: 'yes', at: [2, '8:09 AM'] } ] },

    { id: 1036, form: 'location', by: 'grace', at: [3, '3:48 PM'],
      answers: { from: 'Virtual School', to: 'Learning Lab, Greenville', first: 18, span: 'One Semester', why: 'I take over the math group in the learning lab until summer.' },
      then: [ { by: 'caleb', do: 'yes', at: [2, '8:17 AM'] } ] },

    { id: 1037, form: 'travel', by: 'nora', at: [2, '8:52 AM'],
      answers: { event: 'State Reading Conference', place: 'Charleston', first: 22, last: 23, cost: 1240, why: 'Two workshops on reading in small groups. I will share the material with the team in February.' },
      then: [ { by: 'joy', do: 'yes', at: [1, '10:34 AM'] } ] },

    { id: 1038, form: 'blackout', by: 'ben', at: [2, '9:27 AM'],
      answers: { first: 8, last: 9, why: 'My son has surgery in Atlanta.', cover: 'Noah Pruitt opens the lab on both days.' },
      then: [ { by: 'marta', do: 'yes', at: [1, '8:44 AM'] } ] },

    { id: 1039, form: 'payment', by: 'mia', at: [2, '11:51 AM'],
      answers: { payee: 'Mia Torres', amount: 118.35, what: 'Snacks for the Open House', budget: 'Events', due: 7 }, then: [] },

    { id: 1040, form: 'outside', by: 'grace', at: [2, '4:02 PM'],
      answers: { employer: 'Self-employed', work: 'Piano Lessons', hours: 4, overlap: 'No', first: 12 }, then: [] },

    { id: 1041, form: 'grievance', by: 'ruth', at: [2, '6:52 PM'],
      answers: { about: 'A Decision About Me', day: -5, what: 'My two groups were given to a colleague while I was in court. Nobody spoke with me before.', wish: 'I would like to talk about it, and to have one of the groups back.' },
      then: [ { by: 'priya', do: 'open', at: [1, '8:06 AM'] } ] },

    { id: 1042, form: 'blackout', by: 'elena', at: [1, '7:45 AM'],
      answers: { first: 6, last: 6, why: 'My sister gets married on that day.', cover: 'Ruth Keller takes the calls.' }, then: [] },

    { id: 1043, form: 'equipment', by: 'ben', at: [1, '8:20 AM'],
      answers: { item: 'A Projector for the Large Room', cost: 3100, why: 'The old one is too dark for daylight. Two quotes: $3,100 and $3,480.', by: 20 }, then: [] },

    { id: 1044, form: 'equipment', by: 'theo', at: [1, '10:14 AM'],
      answers: { item: 'Two Desk Chairs', cost: 680, why: 'The wheels are broken on both.', by: 12 }, then: [] },

    { id: 1045, form: 'travel', by: 'grace', at: [1, '1:39 PM'],
      answers: { event: 'Math Teachers’ Day', place: 'Rock Hill', first: 19, last: 19, cost: 310, why: 'One day on teaching fractions online.' }, then: [] },

    { id: 1046, form: 'equipment', by: 'joy', at: [1, '3:05 PM'],
      answers: { item: 'A Label Printer', cost: 159, why: 'We label every laptop by hand.', by: 10 }, then: [] }
  ];

  /* Requests that the start page leads to. */
  D.paths = { finished: 1021, returned: 1031, trip: 1037, grievance: 1041 };

  /* One policy question that already waits for a person. */
  D.seedQuestions = [
    { by: 'theo', at: [2, '2:22 PM'], text: 'Can a volunteer sit in on my online class?' }
  ];
})(window.DEMO);
