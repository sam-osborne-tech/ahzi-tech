// Made-up records of a made-up organization. No person, partner, project, contract or amount is real.
export const people = [
  { id: 'research', role: 'Research Manager', groups: ['Research', 'All Staff'] },
  { id: 'finance', role: 'Finance Analyst', groups: ['Finance', 'All Staff'] },
  { id: 'stories', role: 'Communications Specialist', groups: ['Communications', 'All Staff'] }
];

export const projects = [
  { number: '26-204-0137', name: 'Soy Resin for Floor Adhesive', partner: 'Riverbend Materials Institute', contract: 'C-2614', budget: 240000, ends: '2026-09-30' },
  { number: '25-118-0042', name: 'Rust-Tolerant Variety Trials', partner: 'Prairie State University', contract: 'C-2507', budget: 510000, ends: '2027-09-30' },
  { number: '22-310-0009', name: 'Soy Foam for Fire Blankets', partner: 'Lakeland Polymer Lab', contract: 'C-2209', budget: 165000, ends: '2023-12-31', closed: '2024-01-15' }
];

const R = 'Research', F = 'Finance', C = 'Communications', A = 'All Staff';
// how: digital, scan or hand (read from a picture of the page)
export const records = [
  { id: 'sm-101', source: 'Smartsheet', place: 'Research Projects', title: 'Soy Resin for Floor Adhesive', groups: [R, F], project: '26-204-0137', partner: 'Riverbend Materials Institute', rule: 'project',
    pages: [{ t: 'Partner: Riverbend Materials Institute. Contract C-2614. Budget $240,000. Ends September 30, 2026. Status: final report due.' }] },
  { id: 'sm-102', source: 'Smartsheet', place: 'Research Projects', title: 'Rust-Tolerant Variety Trials', groups: [R, F], project: '25-118-0042', partner: 'Prairie State University', rule: 'project',
    pages: [{ t: 'Partner: Prairie State University. Contract C-2507. Budget $510,000. Ends September 30, 2027. Status: third season planned.' }] },
  { id: 'sm-103', source: 'Smartsheet', place: 'Research Projects', title: 'Soy Foam for Fire Blankets', groups: [R, F], project: '22-310-0009', partner: 'Lakeland Polymer Lab', rule: 'project',
    pages: [{ t: 'Partner: Lakeland Polymer Lab. Contract C-2209. Budget $165,000. Closed January 15, 2024.' }] },
  { id: 'sm-201', source: 'Smartsheet', place: 'Budget Plan', title: 'Riverbend, option year', groups: [F], project: '26-204-0137', partner: 'Riverbend Materials Institute', rule: 'budget',
    pages: [{ t: 'Next year for Riverbend: $180,000 requested for an option year. Not approved yet.' }] },
  { id: 'sm-202', source: 'Smartsheet', place: 'Budget Plan', title: 'Prairie State, third season', groups: [F], project: '25-118-0042', partner: 'Prairie State University', rule: 'budget',
    pages: [{ t: 'Next year for Prairie State: $170,000 approved for the third season of the rust trials.' }] },
  { id: 'sm-301', source: 'Smartsheet', place: 'Story Calendar', title: 'Story on the soy floor', groups: [C, R], project: '26-204-0137', rule: 'story',
    pages: [{ t: 'Story on the soy floor adhesive from Riverbend planned for March next year. A picture of the test floor is needed.' }] },
  { id: 'sm-302', source: 'Smartsheet', place: 'Story Calendar', title: 'Film on the rust trials', groups: [C, R], project: '25-118-0042', rule: 'story',
    pages: [{ t: 'Short film on soybeans that stand up to rust. Field visit in July.' }] },

  { id: 'sp-01', source: 'SharePoint', place: 'Contracts', title: 'C-2614 Research Agreement.pdf', groups: [R, F], project: '26-204-0137', contract: 'C-2614', partner: 'Riverbend Materials Institute', rule: 'project',
    pages: [
      { p: 4, t: 'Hourly rates for Riverbend: $145 for a senior scientist, $70 for a technician.', how: 'digital' },
      { p: 5, t: 'Travel is paid only if the Board has approved the trip in writing.', how: 'digital' },
      { p: 6, t: 'An invoice may be sent after the quarterly report for the same period has been accepted.', how: 'digital' },
      { p: 9, t: 'Work after September 30, 2026 is not paid without an amendment.', how: 'digital' }] },
  { id: 'sp-02', source: 'SharePoint', place: 'Contracts', title: 'C-2614 Amendment 1.pdf', groups: [R, F], project: '26-204-0137', contract: 'C-2614', partner: 'Riverbend Materials Institute', rule: 'project',
    pages: [{ p: 1, t: 'The total of the agreement with Riverbend rises from $210,000 to $240,000. All other terms stay as they are.', how: 'scan' }] },
  { id: 'sp-03', source: 'SharePoint', place: 'Reports', title: '0137 Quarterly Report 3.docx', groups: [R], project: '26-204-0137', partner: 'Riverbend Materials Institute', rule: 'project',
    pages: [
      { p: 3, t: 'After seven days the soy floor adhesive reached a bond strength of 1.9 megapascals. The target was 1.5.', how: 'digital' },
      { p: 5, t: 'The resin holds 62 percent soy by weight.', how: 'digital' }] },
  { id: 'sp-04', source: 'SharePoint', place: 'Field Notes', title: 'Rust Trials, July.pdf', groups: [R], project: '25-118-0042', partner: 'Prairie State University', rule: 'project',
    pages: [
      { p: 7, t: 'Plot 14: first rust seen on July 9. Line PS-21 still clean.', how: 'hand' },
      { p: 9, t: 'Rain on 11 of 14 days. Plots 3 and 4 not scored.', how: 'hand' }] },
  { id: 'sp-05', source: 'SharePoint', place: 'Contracts', title: 'C-2507 Research Agreement.pdf', groups: [R, F], project: '25-118-0042', contract: 'C-2507', partner: 'Prairie State University', rule: 'project',
    pages: [
      { p: 3, t: 'The total of the agreement with Prairie State is $510,000 for three seasons.', how: 'digital' },
      { p: 4, t: 'Hourly rates for Prairie State: $128 for a senior scientist, $58 for a technician.', how: 'digital' },
      { p: 6, t: 'An invoice may be sent after the quarterly report for the same period has been accepted.', how: 'digital' },
      { p: 7, t: 'Staff of the Board may visit the field after one week of notice.', how: 'digital' },
      { p: 9, t: 'Work after September 30, 2027 is not paid without an amendment.', how: 'digital' }] },
  { id: 'sp-06', source: 'SharePoint', place: 'Reports', title: 'C-2209 Final Report.pdf', groups: [R], project: '22-310-0009', contract: 'C-2209', partner: 'Lakeland Polymer Lab', rule: 'project',
    pages: [{ p: 12, t: 'The soy foam passed the small flame test in 8 of 10 samples.', how: 'scan' }] },
  { id: 'sp-07', source: 'SharePoint', place: 'Contracts', title: 'C-2209 Research Agreement.pdf', groups: [R, F], project: '22-310-0009', contract: 'C-2209', partner: 'Lakeland Polymer Lab', rule: 'project',
    pages: [{ p: 4, t: 'Hourly rate for Lakeland: $118 for a senior scientist.', how: 'scan' }] },
  { id: 'sp-08', source: 'SharePoint', place: 'Approved for Print', title: 'Fact Sheet, Soy in Flooring.pdf', groups: [A], project: '26-204-0137', rule: 'story',
    pages: [{ p: 1, t: 'Floor adhesive made with soy resin was stronger than its target in laboratory tests.', how: 'digital' }] },
  { id: 'sp-09', source: 'SharePoint', place: 'Personnel', title: 'Interview Notes.docx', groups: ['Personnel'], rule: 'staff',
    pages: [{ p: 1, t: 'Second round for the open position in finance on August 12.', how: 'digital' }] },
  { id: 'sp-10', source: 'SharePoint', place: 'Reports', title: '0042 Quarterly Report 7.docx', groups: [R], project: '25-118-0042', partner: 'Prairie State University', rule: 'project',
    pages: [{ p: 2, t: 'Line PS-21 gave 4.1 bushels an acre more than the check when rust was present.', how: 'digital' }] },

  { id: 'ac-01', source: 'Acho', place: 'Invoices', title: 'Invoice RB-0093', groups: [F], project: '26-204-0137', contract: 'C-2614', partner: 'Riverbend Materials Institute', rule: 'money',
    invoice: { from: '2026-04-01', to: '2026-06-30', total: 37200, report: 'Quarterly Report 3', lines: [['Senior scientist', 160, 145], ['Technician', 200, 70]] },
    pages: [{ t: 'Riverbend Materials Institute, April 1 to June 30, 2026. Senior scientist 160 hours at $145, technician 200 hours at $70. Total $37,200.' }] },
  { id: 'ac-02', source: 'Acho', place: 'Invoices', title: 'Invoice RB-0097', groups: [F], project: '26-204-0137', contract: 'C-2614', partner: 'Riverbend Materials Inst.', rule: 'money',
    invoice: { from: '2026-09-01', to: '2026-10-15', total: 30700, report: 'Quarterly Report 4', lines: [['Senior scientist', 120, 158], ['Technician', 150, 70], ['Travel', 1, 1240]] },
    pages: [{ t: 'Riverbend Materials Inst., September 1 to October 15, 2026. Senior scientist 120 hours at $158 an hour, technician 150 hours at $70 an hour, travel $1,240. Total $30,700.' }] },
  { id: 'ac-03', source: 'Acho', place: 'Invoices', title: 'Invoice PS-2231', groups: [F], project: '25-118-0042', contract: 'C-2507', partner: 'Prairie State Univ.', rule: 'money',
    invoice: { from: '2026-07-01', to: '2026-09-30', total: 29500, report: 'Quarterly Report 7', lines: [['Senior scientist', 90, 128], ['Technician', 310, 58]] },
    pages: [{ t: 'Prairie State Univ., July 1 to September 30, 2026. Senior scientist 90 hours at $128, technician 310 hours at $58. Total $29,500.' }] },
  { id: 'ac-04', source: 'Acho', place: 'Payments', title: 'Payment 88412', groups: [F], partner: 'Riverbend Material Institute', rule: 'money',
    pages: [{ t: 'Paid to Riverbend Material Institute on July 28, 2026: $37,200.' }] },
  { id: 'ac-05', source: 'Acho', place: 'Payments', title: 'Payment 88730', groups: [F], partner: 'Prairie State Veterinary College', rule: 'money',
    pages: [{ t: 'Paid to Prairie State Veterinary College on August 14, 2026: $6,400.' }] },
  { id: 'ac-06', source: 'Acho', place: 'Payments', title: 'Payment 71055', groups: [F], partner: 'Lakeland Polymers LLC', rule: 'money',
    pages: [{ t: 'Paid to Lakeland Polymers LLC on December 4, 2023: $12,300.' }] },

  { id: 'ex-01', source: 'Open Research', place: 'Publications', title: 'Soy Resins in Adhesives, a Review', groups: [A], rule: 'open',
    pages: [{ p: 2, t: 'The bond strength reported for soy adhesives lies between 1.1 and 2.3 megapascals.', how: 'digital' }] },
  { id: 'ex-02', source: 'Open Research', place: 'Patents', title: 'Patent EX-1182, Floor Adhesive with a Plant Resin', groups: [A], rule: 'open',
    pages: [{ p: 1, t: 'The claimed resin holds 40 to 70 percent soy by weight.', how: 'digital' }] }
];

// what waits in the source systems and comes in with the next update
export const waiting = {
  Smartsheet: {
    changed: [{ id: 'sm-101', pages: [{ t: 'Partner: Riverbend Materials Institute. Contract C-2614. Budget $240,000. Ended September 30, 2026. Status: final report received.' }] }],
    added: [{ id: 'sm-303', source: 'Smartsheet', place: 'Story Calendar', title: 'Farm visit in spring', groups: [C, R], project: '25-118-0042', rule: 'story', pages: [{ t: 'Farm visit with three growers who test the rust-tolerant line. Planned for May.' }] }],
    deleted: ['sm-302']
  },
  SharePoint: {
    added: [{ id: 'sp-11', source: 'SharePoint', place: 'Reports', title: '0137 Final Report.pdf', groups: [R], project: '26-204-0137', contract: 'C-2614', partner: 'Riverbend Materials Institute', rule: 'project', pages: [{ p: 6, t: 'After 28 days the soy floor adhesive reached a bond strength of 2.2 megapascals.', how: 'scan' }] }],
    shared: [{ id: 'sp-03', groups: [R, C] }]
  },
  Acho: {
    busy: true,
    added: [{ id: 'ac-07', source: 'Acho', place: 'Payments', title: 'Payment 88790', groups: [F], partner: 'Prairie State University', rule: 'money', pages: [{ t: 'Paid to Prairie State University on November 3, 2026: $29,500.' }] }]
  },
  'Open Research': {}
};

export const rules = {
  project: { name: 'Contracts, reports and project rows', years: 3, after: 'the project closes' },
  money: { name: 'Invoices and payments', years: 7, after: 'the payment' },
  budget: { name: 'Budget plans', years: 5, after: 'the budget year' },
  story: { name: 'Stories and fact sheets', years: 2, after: 'they appear' },
  staff: { name: 'Personnel records', years: 4, after: 'the decision' },
  open: { name: 'Open research', years: null, after: '' }
};

// what the contract check compares, with the page where the contract says it
export const terms = {
  'C-2614': { file: 'C-2614 Research Agreement.pdf', rates: { 'Senior scientist': 145, Technician: 70 }, ratePage: 4, travelPage: 5, travelApproved: false, reportPage: 6, endPage: 9, ends: '2026-09-30', total: 240000, totalFile: 'C-2614 Amendment 1.pdf', totalPage: 1, before: { 'ac-01': 134700, 'ac-02': 171900 } },
  'C-2507': { file: 'C-2507 Research Agreement.pdf', rates: { 'Senior scientist': 128, Technician: 58 }, ratePage: 4, reportPage: 6, endPage: 9, ends: '2027-09-30', total: 510000, totalFile: 'C-2507 Research Agreement.pdf', totalPage: 3, before: { 'ac-03': 288400 } }
};
export const acceptedReports = ['Quarterly Report 3', 'Quarterly Report 7'];

export const questions = [
  'What is the hourly rate for Riverbend?',
  'What bond strength did the soy floor adhesive reach?',
  'When was rust first seen?',
  'What is planned for Riverbend next year?'
];

// words that mean nearly the same; the platform itself would use the embeddings that the customer creates
export const near = [
  ['strong', 'stronger', 'strength', 'bond'], ['rate', 'rates', 'hour', 'hours', 'hourly'], ['next', 'planned', 'option', 'requested'],
  ['rust', 'pustules', 'disease'], ['film', 'story', 'stories'], ['fire', 'flame'], ['cost', 'budget', 'total'], ['yield', 'bushels'], ['adhesive', 'adhesives', 'glue', 'resin', 'resins']
];
