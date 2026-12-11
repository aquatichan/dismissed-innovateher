// Authored fictional vignettes. Keep the case IDs stable for review exports.
export const protocol = 'dismissed-vignette-1.0';
export const reviewCases = [
  {
    id: 'V01', age: 'Teen',
    narrative: 'I have had lower-belly cramps each month since last fall. They are worst on the second day of bleeding. I left school early three times this term. I would like to know what information to bring if I need another visit.',
    brief: ['Lower-belly cramps recurring since last fall.', 'Hardest on the second day of bleeding.', 'Left school early three times this term.', 'Question for the visit: What information should I bring if I need another visit?'],
  },
  {
    id: 'V02', age: 'Adult',
    narrative: 'The pain comes when I poo on my period. It happened in four of the five cycles I remember. The pain kept me from finishing two shifts. I am not sure whether I get it at other times.',
    brief: ['Pain with bowel movements during 4 of 5 recalled periods.', 'Timing outside periods uncertain.', 'Did not finish two shifts because of pain.'],
  },
  {
    id: 'V03', age: 'Teen',
    narrative: 'My first period was less than a year ago. The spacing has varied since then. My sister has endometriosis. I have no pelvic pain myself. I want to describe my cycle without guessing what it means.',
    brief: ['First period less than one year ago. Spacing has varied since then.', 'Patient reports no pelvic pain.', 'Family history: sister has endometriosis.', 'Visit goal: describe cycle history and ask what to record.'],
  },
  {
    id: 'V04', age: 'Adult',
    narrative: 'On my heaviest days I sometimes bleed through a pad before my class ends. I have not written down how often. I stayed home once last month but I did not know whether the bleeding was the reason.',
    brief: ['Reports occasional bleeding through a pad during class on heaviest days.', 'Frequency unrecorded.', 'Stayed home once last month. Relationship to bleeding uncertain.'],
  },
  {
    id: 'V05', age: 'Teen',
    narrative: 'I used to get stomach pain after running, but that stopped. This month I felt burning when I peed. I am not sure if it was related to my period. I had to sit out soccer once.',
    brief: ['New burning during urination this month.', 'Timing relative to periods uncertain.', 'Sat out soccer once.', 'Past stomach pain after running has resolved.'],
  },
  {
    id: 'V06', age: 'Adult',
    narrative: 'Some months I have gone six or seven weeks between periods. I have noticed more hair on my chin recently, and I do not know if the two changes are connected. There are no previous test results to bring.',
    brief: ['Reports 6–7 weeks between periods in some months.', 'Reports recent increase in chin hair.', 'No prior test results available to bring.', 'Visit question: Could these changes be related?'],
  },
];

export function schedule(code) {
  const parity = [...code.toUpperCase()].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 2;
  return [0, 1].flatMap(block => reviewCases.map((fixture, index) => ({
    fixture, format: (index + parity + block) % 2 ? 'structured' : 'narrative',
  })));
}
