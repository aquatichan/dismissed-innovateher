import { dismissals } from './dismissals.ts';
import { shortDate } from './model.ts';

// A log of past appointments: who was seen, what was said, what was tried and whether it
// helped. NICE NG73 says to consider referral when initial treatment is not effective, not
// tolerated or not suitable, so the log makes "tried, didn't help" visible across visits.
export const visitWho = ['GP or doctor', 'School nurse', 'Nurse', 'Gynaecologist', 'Urgent care', 'Other'] as const;
export const visitTried = ['Painkillers', 'The pill or hormones', 'Blood test', 'Scan', 'Referral', 'Nothing'] as const;
export const visitOutcomes = ['Helped', 'Partly', 'No change', 'Worse', 'Too early to tell'] as const;
export type Visit = {
  date: string;
  who: typeof visitWho[number] | '';
  heard: string[];
  said: string;
  tried: (typeof visitTried[number])[];
  outcome: typeof visitOutcomes[number] | '';
  next: string;
};
export const visitSaidLimit = 140;
export const visitNextLimit = 100;
export const emptyVisit: Visit = { date: '', who: '', heard: [], said: '', tried: [], outcome: '', next: '' };

const treatments = ['Painkillers', 'The pill or hormones'] as const;
const failed = (outcome: Visit['outcome']) => outcome === 'No change' || outcome === 'Worse';
export const heardLabel = (id: string) => dismissals.find(item => item.id === id)?.said.replace(/[“”]/g, '') ?? id;

export function summarizeVisits(visits: readonly Visit[]) {
  const sorted = [...visits].sort((a, b) => a.date.localeCompare(b.date));
  const toldNormal = sorted.filter(visit => visit.heard.length > 0).length;
  const notWorking = [...new Set(sorted.flatMap(visit => failed(visit.outcome) ? visit.tried.filter(item => (treatments as readonly string[]).includes(item)) : []))];
  const referred = sorted.some(visit => visit.tried.includes('Referral'));
  return {
    sorted,
    count: sorted.length,
    toldNormal,
    notWorking,
    referred,
    // Shown in the app with its source; the brief states the facts only.
    suggestReferralQuestion: notWorking.length > 0 && !referred,
  };
}

export function visitLine(visit: Visit) {
  return [
    shortDate(visit.date),
    visit.who,
    visit.heard.length ? 'told: ' + visit.heard.map(heardLabel).join('; ') : '',
    visit.tried.length ? 'tried: ' + visit.tried.join(', ').toLowerCase() : '',
    visit.outcome ? visit.outcome.toLowerCase() : '',
  ].filter(Boolean).join(' · ');
}

export function visitBriefLines(visits: readonly Visit[]) {
  const summary = summarizeVisits(visits);
  if (!summary.count) return [];
  const head = summary.count + (summary.count === 1 ? ' previous visit' : ' previous visits') + ' about these symptoms since ' + shortDate(summary.sorted[0].date) + '.';
  return [
    head,
    ...summary.sorted.slice(-3).map(visitLine),
    summary.notWorking.length ? 'Tried without enough improvement: ' + summary.notWorking.join(', ').toLowerCase() + '.' : '',
  ].filter(Boolean);
}

export function parseVisits(input: unknown): Visit[] | null {
  if (input === undefined) return [];
  if (!Array.isArray(input) || input.length > 100) return null;
  const str = (value: unknown, max: number) => typeof value === 'string' && value.length <= max;
  const ok = input.every(item => item && typeof item === 'object' &&
    typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && new Date(item.date + 'T00:00:00Z').toISOString().slice(0, 10) === item.date &&
    ['', ...visitWho].includes(item.who) && ['', ...visitOutcomes].includes(item.outcome) &&
    Array.isArray(item.heard) && item.heard.length <= dismissals.length && item.heard.every((id: unknown) => dismissals.some(entry => entry.id === id)) &&
    Array.isArray(item.tried) && item.tried.length <= visitTried.length && item.tried.every((value: unknown) => (visitTried as readonly unknown[]).includes(value)) &&
    str(item.said, visitSaidLimit) && str(item.next, visitNextLimit));
  return ok ? input.map(item => ({ date: item.date, who: item.who, heard: [...item.heard], said: item.said, tried: [...item.tried], outcome: item.outcome, next: item.next })) : null;
}

export const exampleVisits: Visit[] = [
  { date: '2025-11-04', who: 'School nurse', heard: ['normal'], said: 'Said cramps are normal at my age and to use a hot water bottle.', tried: ['Nothing'], outcome: 'No change', next: '' },
  { date: '2026-03-18', who: 'GP or doctor', heard: ['ibuprofen'], said: 'Told to take ibuprofen on the first days of my period.', tried: ['Painkillers'], outcome: 'No change', next: 'Come back if it gets worse' },
  { date: '2026-08-22', who: 'GP or doctor', heard: ['pill'], said: 'Started the combined pill to see if it helps.', tried: ['The pill or hormones'], outcome: 'No change', next: 'Review in November' },
];
