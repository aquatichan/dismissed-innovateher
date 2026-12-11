import { defaultQuestions, exampleDiary, symptomKinds, type Detail, type DiaryEntry } from './model';
import type { HistoryAnswers } from './History';
import { findPatterns } from './patternRules';
import { exampleVisits, parseVisits, type Visit } from './visitLog';

export type Draft = {
  note: string;
  concern: string;
  details: Detail[];
  questions: string[];
  diary: DiaryEntry[];
  answers: HistoryAnswers;
  prep: string[];
  visits: Visit[];
};

export const draftKey = 'dismissed.demo.v2';
const saveOffKey = 'dismissed.save-off';

// Saving to this browser is on unless the person turned it off.
export function readSavePreference() {
  try { return localStorage.getItem(saveOffKey) !== '1'; } catch { return false; }
}
export function writeSavePreference(on: boolean) {
  try { on ? localStorage.removeItem(saveOffKey) : localStorage.setItem(saveOffKey, '1'); return true; } catch { return false; }
}
export const exampleDraft: Draft = {
  note: 'It feels like a deep ache below my belly button. It eases as soon as my period finishes. I keep soaking right through a pad. It feels like burning every time I pass urine. I left soccer training early. Maybe I missed school?',
  concern: 'Recurring pelvic pain and changes during my period.',
  details: [],
  questions: [defaultQuestions[0], '', ''],
  diary: exampleDiary,
  answers: { onset: 'Around two years ago', firstPeriod: '4', school: 'Left soccer practice early' },
  prep: [],
  visits: exampleVisits,
};
export const blankDraft: Draft = { note: '', concern: '', details: [], questions: ['', '', ''], diary: [], answers: {}, prep: [], visits: [] };

export function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(draftKey);
    if (!raw) return null;
    return parseDraft(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function parseDraft(input: unknown): Draft | null {
  if (!input || typeof input !== 'object') return null;
  const data = input as Partial<Draft>;
  const obj = (value: unknown): value is object => Boolean(value && typeof value === 'object');
  const str = (value: unknown, max: number) => typeof value === 'string' && value.length <= max;
  const list = (value: unknown, max: number): value is unknown[] => Array.isArray(value) && value.length <= max;
  const integer = (value: unknown, min: number, max: number) =>
    typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
  const validDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  };
  if (!str(data.note, 700) || !str(data.concern, 180) ||
      !list(data.details, symptomKinds.length) || !list(data.questions, 3) || data.questions.length !== 3 ||
      !list(data.diary, 4000) || !obj(data.answers) || Array.isArray(data.answers) || !list(data.prep, 20)) return null;
  const visits = parseVisits(data.visits);
  if (!visits) return null;
  const details = data.details as Draft['details'];
  if (!details.every(detail => obj(detail) && symptomKinds.some(kind => kind.id === detail.kind) && str(detail.value, 120)) ||
      new Set(details.map(detail => detail.kind)).size !== details.length || !data.questions.every(q => str(q, 120))) return null;
  const diary = data.diary as Draft['diary'];
  if (!diary.every(entry => obj(entry) && typeof entry.date === 'string' && validDate(entry.date) &&
      (entry.pain === null || integer(entry.pain, 0, 10)) && (entry.cycleDay === null || integer(entry.cycleDay, 1, Number.MAX_SAFE_INTEGER)) &&
      ['', 'None', 'Light', 'Moderate', 'Heavy'].includes(entry.bleeding) && ['', 'Yes', 'No'].includes(entry.bowel) &&
      [undefined, '', 'Yes', 'No'].includes(entry.bladder) && [undefined, '', 'Yes', 'No'].includes(entry.sex) &&
      str(entry.impact, 80) && (entry.notes === undefined || str(entry.notes, 140))) ||
      new Set(diary.map(entry => entry.date)).size !== diary.length) return null;
  const answers = Object.entries(data.answers);
  if (answers.length > 40 || !answers.every(([name, value]) => /^[A-Za-z0-9]{1,40}$/.test(name) && str(value, 100)) ||
      !data.prep.every(item => str(item, 40))) return null;
  return {
    note: data.note!, concern: data.concern!, details, questions: data.questions as string[],
    diary: [...diary].sort((left, right) => left.date.localeCompare(right.date)), answers: Object.fromEntries(answers), prep: data.prep as string[], visits,
  };
}

export function writeDraft(draft: Draft | null) {
  try {
    if (draft) localStorage.setItem(draftKey, JSON.stringify(draft));
    else localStorage.removeItem(draftKey);
    return true;
  } catch {
    return false;
  }
}

export function downloadFile(file: Blob, filename: string) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(file);
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function buildQuestions(draft: Draft): string[] {
  // Questions come from the user's own matched patterns first, then general follow-up.
  const fromPatterns = findPatterns(draft).map(pattern => pattern.ask);
  return [
    ...fromPatterns,
    !draft.answers.treatments && 'What would you like to know about anything I’ve already tried?',
    'What should I track before my next visit?',
    'When should I follow up?',
  ].filter((question): question is string => Boolean(question)).slice(0, 3);
}
