export const noteLimit = 700;
export const detailLimit = 120;
export const questionLimit = 120;

// Single source of truth for symptom categories. Categories follow the symptom groups in
// NICE NG73 rec 1.3.1 (period pain affecting daily life, deep pain during or after sex,
// period-related bowel symptoms, period-related urinary symptoms) and the 2023 International
// PCOS (now PMOS) Guideline features (cycle irregularity, clinical hyperandrogenism).
// Bowel and bladder are kept separate: in Nnoaham et al. 2012, pain on opening bowels during
// periods was the strongest consistent predictor, while urinary pain in general was not.
export const symptomRules = [
  ['pain', 'Period or pelvic pain', /\b(cramps?|pelvic pain|period pain|lower (?:belly|abdominal) pain|painful periods?)\b/i],
  ['timing', 'Timing', /\b(on (?:my|their) period|during (?:my|their) periods?|before (?:my|their) periods?|after (?:my|their) periods?|between (?:my|their) periods?|first (?:day|two days) of (?:my|their) period|every (?:month|cycle|period))\b/i],
  ['bleeding', 'Heavy or unusual bleeding', /\b(heavy (?:bleeding|flow|periods?)|spotting|bleed(?:ing)? through|bleeding between periods|flood(?:s|ed|ing)? (?:through|my)|blood clots?|(?:change|soak|fill)(?:s|ed|ing)? (?:through )?(?:my |a )?(?:pad|tampon|cup)s? (?:every|each) (?:hour|1 hour|2 hours|two hours|hour or two)|periods? (?:lasts?|go(?:es)? on for) (?:8|9|1\d|eight|nine|ten|eleven|twelve|two weeks)(?: days)?)\b/i],
  ['bowel', 'Pain with bowel movements', /\b(?:(?:hurts?|pain(?:ful)?) (?:when|to|while) (?:i )?(?:poo[p]?|have a bowel movement|go number two)|pain(?:ful)? (?:with|during) (?:bowel movements?|pooping)|painful (?:bowel movements?|poops?))\b/i],
  ['bladder', 'Pain passing urine', /\b(?:(?:hurts?|pain(?:ful)?|burn(?:s|ing)?|stings?) (?:when|to|while) (?:i )?(?:pee|urinate|wee)|pain(?:ful)? (?:with|during) (?:urination|peeing)|painful (?:urination|peeing)|blood in my (?:pee|urine))\b/i],
  ['sex', 'Pain during or after sex', /\b(?:(?:pain(?:ful)?|hurts?|hurting|aches?|aching) (?:during|after|with) sex|sex (?:hurts|is painful|is sore)|painful (?:sex|intercourse)|dyspareunia)\b/i],
  ['relief', 'Pain relief not helping', /\b(?:painkillers?|pain ?relief|pain (?:meds?|pills?)|ibuprofen|advil|motrin|naproxen|aleve|paracetamol|acetaminophen|tylenol|midol|medicine|meds)\b[^.!?]*?\b(?:do(?:es)?n['’]?t (?:help|work|do anything|touch it)|do(?:es)? nothing|(?:is|are)n['’]?t (?:helping|working)|not (?:helping|working)|barely (?:help|helps|touch(?:es)? it)|stopped working|never helps?|no longer helps?)/i],
  ['impact', 'Daily impact', /\b(?:(?:miss(?:ed|ing)?|skip(?:ped|ping)?|stay(?:ed|ing)? home from) (?:some |[a-z]+ days? of )?(?:school|class|work|practice|sports|plans|activities)|(?:sent|go|went|had to go) home from (?:school|work)|nurse['’]?s office)\b/i],
  ['cycle', 'Cycle regularity', /\b(?:irregular (?:cycles?|periods?)|missed periods?|skipped periods?|late periods?|(?:have(?:n['’]?t| not)|has(?:n['’]?t| not)) (?:had|gotten|got) (?:a|my) period|no periods? (?:for|since|in)|(?:went|gone|going) \w+ (?:months?|weeks?) without (?:a|my) period)\b/i],
  ['androgen', 'Skin and hair changes', /\b(?:facial hair|chin hair|coarse hair|persistent acne|severe acne|hair thinning|thinning hair|hair loss)\b/i],
] as const;

// Statements that read as negated grammatically but describe a symptom. They lift only the
// negation blocker; attributed, quoted, hypothetical and uncertain wording still abstain.
export const assertedNegations: readonly (readonly [SymptomKind, RegExp])[] = [
  ['relief', symptomRules.find(([kind]) => kind === 'relief')![2]],
  ['cycle', /\b(?:(?:have(?:n['’]?t| not)|has(?:n['’]?t| not)) (?:had|gotten|got) (?:a|my) period|no periods? (?:for|since|in)|period (?:hasn['’]?t|has not) (?:come|came|started))\b/i],
];

// Wording that warrants urgent care guidance rather than an appointment brief (NHS pelvic pain guidance).
export const urgentPattern = /\b(?:faint(?:ed|ing|s)?|passed out|pass out|blacked out|black out|worst pain (?:of my life|ever)|can['’]?t stand up)\b/i;

export type SymptomKind = typeof symptomRules[number][0];
export type Detail = { kind: SymptomKind; value: string };
export type Suggestion = Detail & { source: string };
export const symptomKinds = symptomRules.map(([id, label]) => ({ id, label }));

const ambiguous = /\b(?:no|not|never|without|den(?:y|ied|ies)|maybe|might|unsure|wonder(?:ing)?|what if|used to|family history|(?:my|a) (?:sister|brother|friend|mom|mother|parent|aunt|cousin)|(?:she|he|they) (?:has|had|get[s]?|miss(?:ed)?|said))\b|\b\w+n['’]t\b/i;
const clauseBreak = /[.!?;\n]+|,\s+|\s+\b(?:but|and)\b\s+/i;

// Lightweight rules-only suggester kept for the keyword fallback tests.
export function suggestDetails(note: string, confirmed: Detail[]): Suggestion[] {
  const clauses = note.match(/[^.!?;\n]+[?]?/g) ?? [];
  const candidates = clauses.filter(clause => !clause.includes('?') && !ambiguous.test(clause))
    .flatMap(clause => clause.split(clauseBreak))
    .map(clause => clause.trim())
    .filter(clause => clause.length > 0 && !ambiguous.test(clause));

  return symptomRules.flatMap(([kind, , pattern]) => {
    if (confirmed.some(detail => detail.kind === kind)) return [];
    const source = candidates.find(clause => pattern.test(clause));
    const phrase = source?.match(pattern)?.[0];
    return source && phrase ? [{ kind, source, value: phrase }] : [];
  });
}

export type YesNo = '' | 'Yes' | 'No';
export type DiaryEntry = {
  date: string;
  pain: number | null;
  cycleDay: number | null;
  bleeding: '' | 'None' | 'Light' | 'Moderate' | 'Heavy';
  bowel: YesNo;
  bladder?: YesNo;
  sex?: YesNo;
  impact: string;
  notes?: string;
};

export function sortedEntries(entries: DiaryEntry[]) {
  return [...entries].sort((a, b) => a.date.localeCompare(b.date));
}

export function saveEntry(entries: DiaryEntry[], entry: DiaryEntry, originalDate: string | null) {
  return sortedEntries([...entries.filter(item => item.date !== (originalDate ?? entry.date)), entry]);
}

export function shortDate(date: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 86400000);
}

export const exampleNote = 'My period cramps get so bad that I missed school. It hurts to poop on my period.';
export const exampleConcern = 'Period pain has been making me miss school.';
export const defaultQuestions = [
  'What could be causing these symptoms?',
  'What should I track before my next visit?',
  'When should I follow up?',
];

// Fixed synthetic dates keep the trend and print demo reproducible.
export const exampleDiary: DiaryEntry[] = Array.from({ length: 6 }, (_, month) => {
  const monthText = String(month + 6).padStart(2, '0');
  return [
    { date: `2026-${monthText}-06`, cycleDay: 1, pain: 6 + month % 3, bleeding: 'Heavy', bowel: 'Yes', bladder: 'No', impact: 'Missed school or work' },
    { date: `2026-${monthText}-07`, cycleDay: 2, pain: 5 + month % 4, bleeding: 'Moderate', bowel: month % 2 ? 'Yes' : '', bladder: '', impact: month % 2 ? 'Left practice early' : '' },
    { date: `2026-${monthText}-09`, cycleDay: 4, pain: 2 + month % 2, bleeding: 'Light', bowel: '', bladder: '', impact: '' },
    { date: `2026-${monthText}-12`, cycleDay: 7, pain: month % 2, bleeding: 'None', bowel: 'No', bladder: 'No', impact: '' },
  ] satisfies DiaryEntry[];
}).flat();
