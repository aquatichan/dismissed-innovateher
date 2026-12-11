import type { HistoryAnswers } from './History';
import { daysBetween, type Detail, type DiaryEntry, type SymptomKind } from './model.ts';

// Deterministic, inspectable matching of what the user entered against published symptom
// lists. Nothing here estimates a probability. Nnoaham et al. (2012) validated their
// symptom model only in women already booked for laparoscopy and wrote that its utility
// "should not be advocated" for self-selected people, so Dismissed shows patterns, not a score.

export type Source = { label: string; url: string };
export const sources = {
  nice: { label: 'NICE NG73 endometriosis guideline, rec. 1.3.1', url: 'https://www.nice.org.uk/guidance/ng73/chapter/Recommendations' },
  niceHmb: { label: 'NICE NG88 heavy menstrual bleeding', url: 'https://www.nice.org.uk/guidance/ng88/chapter/Recommendations' },
  nnoaham: { label: 'Nnoaham et al. 2012, Fertil Steril', url: 'https://doi.org/10.1016/j.fertnstert.2012.04.022' },
  pmos: { label: '2023 International PCOS Guideline (adolescent recommendations)', url: 'https://doi.org/10.1186/s12916-025-03901-w' },
  pmosAdult: { label: '2023 International PCOS Guideline', url: 'https://www.monash.edu/medicine/mchri/pcos/guideline' },
  rename: { label: 'PCOS renamed PMOS, The Lancet, May 2026', url: 'https://www.yalemedicine.org/news/pcos-is-renamed-pmos' },
  nhs: { label: 'NHS pelvic pain guidance', url: 'https://www.nhs.uk/symptoms/pelvic-pain/' },
} satisfies Record<string, Source>;

export const limitsStatement = 'Not a score or a diagnosis. These patterns match what you entered against published symptom lists. Symptom-only models are limited: in women already booked for surgery, Nnoaham et al. (2012) reported an AUC of 0.68 for any-stage endometriosis without ultrasound, and they advised against using such models for self-selected people. A short list does not rule anything out.';
export const shortLimits = 'Patterns are matched from published symptom lists, not scored. Symptom-only models reach an AUC of about 0.68 for any-stage endometriosis (Nnoaham 2012, surgical cohort).';

export type Pattern = {
  id: string;
  title: string;
  evidence: string[];
  why: string;
  ask: string;
  sources: Source[];
};

type Input = { details: Detail[]; answers: HistoryAnswers; diary: DiaryEntry[] };

const negative = /^\s*(?:no|nope|never|not|none|n\/a|na)\b/i;
export const affirmative = (value?: string) => Boolean(value?.trim()) && !negative.test(value!);
const detail = (details: Detail[], kind: SymptomKind) => details.find(item => item.kind === kind)?.value;
const plural = (count: number, word: string) => count + ' ' + word + (count === 1 ? '' : 's');
const isPeriodDay = (entry: DiaryEntry) => entry.bleeding === 'Light' || entry.bleeding === 'Moderate' || entry.bleeding === 'Heavy';

export function findPatterns({ details, answers, diary }: Input): Pattern[] {
  const periodDays = diary.filter(isPeriodDay);
  const patterns: Pattern[] = [];
  const add = (pattern: Pattern) => { if (pattern.evidence.length) patterns.push(pattern); };

  const ratedPeriod = periodDays.filter(entry => entry.pain !== null);
  const strongPain = ratedPeriod.filter(entry => (entry.pain ?? 0) >= 5);
  const impactPeriod = periodDays.filter(entry => entry.impact.trim());
  const painDetail = detail(details, 'pain');
  const impactDetail = detail(details, 'impact') ?? (affirmative(answers.school) ? answers.school : undefined);
  const hasPain = painDetail || strongPain.length > 0;
  const hasImpact = impactDetail || impactPeriod.length > 0;
  add({
    id: 'pain-impact',
    title: 'Period pain that interrupts daily life',
    evidence: hasPain && hasImpact ? [
      painDetail && 'You described: “' + painDetail + '”',
      strongPain.length > 0 && 'Pain 5/10 or higher on ' + plural(strongPain.length, 'bleeding day') + ' of ' + ratedPeriod.length + ' rated',
      impactDetail && 'Impact: “' + impactDetail + '”',
      impactPeriod.length > 0 && 'Missed or stopped activities on ' + plural(impactPeriod.length, 'bleeding day'),
    ].filter((line): line is string => Boolean(line)) : [],
    why: 'NICE lists period-related pain that affects daily activities and quality of life among symptoms that should prompt clinicians to consider endometriosis, including in people aged 17 and under. In Nnoaham et al., period pain limiting work or daily activities was consistently associated with moderate to severe endometriosis.',
    ask: 'Could something other than ordinary period pain be causing this, and what would we check first?',
    sources: [sources.nice, sources.nnoaham],
  });

  const bowelDays = periodDays.filter(entry => entry.bowel === 'Yes');
  const bowelDetail = detail(details, 'bowel') ?? (affirmative(answers.bowelPain) ? answers.bowelPain : undefined);
  add({
    id: 'bowel',
    title: 'Pain with bowel movements during periods',
    evidence: [
      bowelDetail && 'You described: “' + bowelDetail + '”',
      bowelDays.length > 0 && 'Recorded on ' + plural(bowelDays.length, 'bleeding day') + ' of ' + periodDays.filter(entry => entry.bowel).length + ' answered',
    ].filter((line): line is string => Boolean(line)),
    why: 'Pain on opening the bowels during periods was the strongest symptom predictor that held up in both phases of Nnoaham et al. NICE lists period-related bowel symptoms, in particular painful bowel movements.',
    ask: 'Is pain when I poo during my period worth investigating?',
    sources: [sources.nnoaham, sources.nice],
  });

  const bladderDays = periodDays.filter(entry => entry.bladder === 'Yes');
  const bladderDetail = detail(details, 'bladder') ?? (affirmative(answers.bladderPain) ? answers.bladderPain : undefined);
  add({
    id: 'bladder',
    title: 'Pain passing urine',
    evidence: [
      bladderDetail && 'You described: “' + bladderDetail + '”',
      bladderDays.length > 0 && 'Recorded on ' + plural(bladderDays.length, 'bleeding day') + ' of ' + periodDays.filter(entry => entry.bladder).length + ' answered',
    ].filter((line): line is string => Boolean(line)),
    why: 'NICE lists period-related or cyclical urinary symptoms, in particular pain passing urine or blood in urine. Pain passing urine has other common causes, such as infection, so timing relative to your period matters.',
    ask: 'Is my pain passing urine linked to my cycle, and should we rule out infection?',
    sources: [sources.nice],
  });

  const sexDays = diary.filter(entry => entry.sex === 'Yes');
  const sexDetail = detail(details, 'sex') ?? (affirmative(answers.sexPain) ? answers.sexPain : undefined);
  add({
    id: 'sex',
    title: 'Deep pain during or after sex',
    evidence: [
      sexDetail && 'You described: “' + sexDetail + '”',
      sexDays.length > 0 && 'Recorded on ' + plural(sexDays.length, 'day'),
    ].filter((line): line is string => Boolean(line)),
    why: 'NICE lists deep pain during or after sexual intercourse among symptoms that should prompt clinicians to consider endometriosis.',
    ask: 'Could the pain I feel during or after sex be connected to my other symptoms?',
    sources: [sources.nice],
  });

  const heavyDays = diary.filter(entry => entry.bleeding === 'Heavy');
  const bleedingDetail = detail(details, 'bleeding') ?? (affirmative(answers.flow) ? answers.flow : undefined);
  add({
    id: 'heavy',
    title: 'Heavy bleeding',
    evidence: [
      bleedingDetail && 'You described: “' + bleedingDetail + '”',
      heavyDays.length >= 2 && 'Heavy bleeding logged on ' + plural(heavyDays.length, 'day'),
    ].filter((line): line is string => Boolean(line)),
    why: 'NICE defines heavy menstrual bleeding by its effect on physical, social, emotional or material quality of life, not by a measured volume. What you had to change because of bleeding is clinically relevant.',
    ask: 'Is my bleeding heavy enough to check my iron levels or look for a cause?',
    sources: [sources.niceHmb],
  });

  const reliefDetail = detail(details, 'relief');
  add({
    id: 'relief',
    title: 'Pain relief not helping',
    evidence: reliefDetail ? ['You described: “' + reliefDetail + '”', answers.treatments?.trim() && 'Tried: ' + answers.treatments.trim()].filter((line): line is string => Boolean(line)) : [],
    why: 'NICE guidance recommends considering referral when initial treatment for suspected endometriosis is not effective, not tolerated or not suitable.',
    ask: 'What are the next options if pain relief isn’t working for me?',
    sources: [sources.nice],
  });

  const cysts = answers.cysts;
  add({
    id: 'cysts',
    title: 'History of ovarian cysts',
    evidence: affirmative(cysts) ? ['You noted: “' + cysts!.trim() + '”'] : [],
    why: 'A past diagnosis of benign ovarian cysts was strongly and consistently associated with endometriosis in Nnoaham et al.',
    ask: 'Should my history of ovarian cysts change what we look for?',
    sources: [sources.nnoaham],
  });

  const pmos = pmosChecklist({ details, answers, diary });
  const cycle = pmos.criteria.find(item => item.id === 'cycle')!;
  const androgen = pmos.criteria.find(item => item.id === 'androgen')!;
  add({
    id: 'cycle',
    title: 'Cycle irregularity',
    evidence: cycle.state === 'reported' ? cycle.evidence : [],
    why: 'Irregular cycles, judged against the number of years since your first period, are one of the features clinicians assess for PMOS (formerly PCOS).',
    ask: pmos.stage === 'adolescent' ? 'Does my cycle pattern count as irregular for how long I have been having periods?' : 'Does my cycle pattern count as irregular, and what else would you check?',
    sources: [sources.pmos],
  });
  add({
    id: 'androgen',
    title: 'Skin or hair changes',
    evidence: androgen.state === 'reported' ? androgen.evidence : [],
    why: 'The PCOS Guideline says self-assessment of unwanted excess hair growth “has a high degree of validity and merits close evaluation”, even if signs are not obvious on examination.',
    ask: 'Could my skin and hair changes be related to my cycle?',
    sources: [sources.pmos],
  });
  return patterns;
}

export type CriterionState = 'reported' | 'not-reported' | 'needs-clinician' | 'not-used';
export type Criterion = { id: string; label: string; state: CriterionState; evidence: string[]; note: string };
export type Stage = 'adolescent' | 'adult' | 'unknown';

export function yearsSinceFirstPeriod(answer?: string): number | null {
  const match = answer?.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const value = Number(match[0]);
  return Number.isFinite(value) && value >= 0 && value < 60 ? value : null;
}

// Period starts come from entries with a cycle day; a start is the date minus (cycle day - 1).
export function cycleLengths(diary: DiaryEntry[]) {
  const starts = [...new Set(diary.flatMap(entry => {
    if (entry.cycleDay === null) return [];
    const time = Date.parse(entry.date + 'T00:00:00Z') - (entry.cycleDay - 1) * 86400000;
    return Number.isFinite(time) ? [new Date(time).toISOString().slice(0, 10)] : [];
  }))].sort();
  return starts.slice(1).map((start, index) => ({ start: starts[index], length: daysBetween(starts[index], start) })).filter(item => item.length > 0);
}

// Irregular-cycle thresholds from the 2023 International Evidence-based PCOS Guideline:
// normal in the first year; 1 to <3 years: <21 or >45 days; 3+ years: <21 or >35 days;
// >90 days for any one cycle from 1 year. Ultrasound and AMH are not used within 8 years.
export function cycleRange(years: number | null) {
  if (years !== null && years < 1) return null;
  return years !== null && years < 3 ? { min: 21, max: 45 } : { min: 21, max: 35 };
}

export function pmosChecklist({ details, answers, diary }: Input) {
  const years = yearsSinceFirstPeriod(answers.firstPeriod);
  const stage: Stage = years === null ? 'unknown' : years < 8 ? 'adolescent' : 'adult';
  const range = cycleRange(years);
  const lengths = cycleLengths(diary);
  const outside = range ? lengths.filter(item => item.length < range.min || item.length > range.max || item.length > 90) : [];
  const cycleDetail = detail(details, 'cycle') ?? (affirmative(answers.cycleChange) ? answers.cycleChange : undefined);
  const cycleEvidence = [
    cycleDetail && 'You described: “' + cycleDetail + '”',
    lengths.length > 0 && 'Logged cycle lengths: ' + lengths.map(item => item.length).join(', ') + ' days',
    range && lengths.length > 0 && (outside.length ? plural(outside.length, 'cycle') + ' outside ' + range.min + '–' + range.max + ' days' : 'All logged cycles within ' + range.min + '–' + range.max + ' days'),
  ].filter((line): line is string => Boolean(line));
  const cycleReported = Boolean(cycleDetail) || outside.length > 0;

  const androgenDetail = detail(details, 'androgen') ?? (affirmative(answers.skinHair) ? answers.skinHair : undefined);
  const criteria: Criterion[] = [
    {
      id: 'cycle', label: 'Irregular cycles',
      state: range === null ? 'not-used' : cycleReported ? 'reported' : 'not-reported',
      evidence: cycleEvidence,
      note: range === null ? 'Irregular cycles are expected in the first year after a first period.'
        : years === null ? 'Add how many years ago your first period was. The irregular range is wider in the first three years (21–45 days).'
        : 'For ' + (years < 3 ? '1 to 3 years' : '3 or more years') + ' since a first period, the guideline treats cycles under ' + range.min + ' or over ' + range.max + ' days as irregular. A long gap can also be a missed log.',
    },
    {
      id: 'androgen', label: 'Signs of high androgens',
      state: androgenDetail ? 'reported' : 'not-reported',
      evidence: androgenDetail ? ['You described: “' + androgenDetail + '”'] : [],
      note: (stage === 'adolescent' ? 'In teens, clinicians look for severe acne and excess hair growth. ' : 'Clinicians look for excess hair growth, acne and hair thinning. ') + 'They confirm with an exam and, if needed, a total and free testosterone blood test.',
    },
    {
      id: 'ovary', label: 'Ovary ultrasound or AMH blood test',
      state: stage === 'adolescent' ? 'not-used' : 'needs-clinician',
      evidence: [],
      note: stage === 'adolescent' ? 'Not used within 8 years of a first period, because ovaries normally look different during adolescence.'
        : 'Needs a test. In adults, it is not required when irregular cycles and high androgens are both confirmed.' + (stage === 'unknown' ? ' Not used in the first 8 years after a first period.' : ''),
    },
    {
      id: 'mimics', label: 'Other causes checked',
      state: 'needs-clinician',
      evidence: [],
      note: 'Clinicians rule out conditions with similar signs, such as thyroid problems, high prolactin and some adrenal conditions.',
    },
  ];
  const both = cycleReported && Boolean(androgenDetail);
  const one = cycleReported !== Boolean(androgenDetail);
  const summary = both ? 'You reported features from both groups clinicians look for. Ask whether a PMOS assessment makes sense.'
    : one && stage === 'adolescent' ? 'You reported one of the two features. The guideline suggests teens with one feature may be at increased risk and should be reassessed over time.'
    : one ? 'You reported one feature. A clinician decides whether further assessment is useful.'
    : 'Your entries do not show either feature yet. That does not rule anything out.';
  return { stage, years, criteria, summary };
}

export type ChartPoint = { cycleDay: number; pain: number; date: string };
export function chartPoints(diary: DiaryEntry[]): ChartPoint[] {
  return diary.flatMap(entry => entry.pain !== null && entry.cycleDay !== null && entry.cycleDay <= 60
    ? [{ cycleDay: entry.cycleDay, pain: entry.pain, date: entry.date }] : []);
}
