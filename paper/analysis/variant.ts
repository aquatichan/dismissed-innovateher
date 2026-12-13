import { assertedNegations, crisisDirect, crisisIndirect, symptomRules, urgentCombo, urgentPattern, type Detail, type Suggestion, type SymptomKind } from '../../src/model.ts';
import { challengeCases, type ChallengeCase, type ChallengeSlice } from '../../src/extraction/corpus.ts';
import { blindCases } from '../../src/extraction/blind.ts';
import { blindCases2 } from '../../src/extraction/blind2.ts';
import { classify, modelTraining } from '../../src/extraction/classifier.ts';

// 'blind' is the current held-out set. 'blind-1' was retired after its errors were inspected.
export type EvaluationSet = 'development' | 'blind-1' | 'blind';

export type ExtractionMode = 'hybrid' | 'rules' | 'model';
export type ExtractionSuggestion = Suggestion & {
  method: 'rule' | 'model';
  score: number | null;
  start: number;
  end: number;
  evidence: string[];
};
export type Abstention = {
  source: string;
  start: number;
  end: number;
  code: 'negated' | 'uncertain' | 'other-person' | 'hypothetical' | 'quoted' | 'low-evidence';
  reason: string;
};
export type UrgentFlag = { source: string; start: number; end: number };
export type ExtractionResult = {
  suggestions: ExtractionSuggestion[];
  abstentions: Abstention[];
  urgent: UrgentFlag[];
  crisis: UrgentFlag[];
  elapsedMs: number;
};

const rules: readonly [SymptomKind, RegExp][] = symptomRules.map(([kind, , pattern]) => [kind, pattern]);

const blockers: readonly [Abstention['code'], RegExp, string][] = [
  ['quoted', /["“”‘]|\b(?:form|note|article|message|website|app|tiktok|reddit|google|youtube|instagram|internet|video|blog|forum|post) (?:says?|said|asks?|mentions?|claims?)\b/i, 'Quoted or referenced wording needs your confirmation.'],
  ['other-person', /^(?:so |and |also |plus )?(?:my|a|her|his) (?:little |big |older |younger |best )?(?:sister|brother|sibling|friend|roommate|mom|mum|mother|parent|dad|father|aunt|cousin|gf|bf|girlfriend|boyfriend|bestie|bff|teammate)\b|\b(?:my|a|her|his) (?:little |big |older |younger |best )?(?:sister|brother|sibling|friend|roommate|mom|mum|mother|parent|dad|father|aunt|cousin|gf|bf|girlfriend|boyfriend|bestie|bff|teammate)(?:['’]s)? (?:has|had|have|gets?|got|says?|said|thinks?|told|also|too|is|was|periods?|cramps?|acne|hair|doctor|always|never|used)\b|\b(?:she|he|they) (?:has|had|gets?|got|miss(?:es|ed)?|says?|said|tells?|told|is|was|bleeds?)\b|\bhers\b|\b(?:her|his) (?:periods?|cramps?|cycle|acne|pain)\b/i, 'This may describe someone else.'],
  ['hypothetical', /\b(?:if i had|if i get|what if|imagine|hypothetically|suppose)\b/i, 'This describes a possible situation.'],
  ['uncertain', /\?|\b(?:maybe|might|perhaps|unsure|wonder(?:ing)?|cannot remember|can['’]t remember|don['’]t know|not sure|whether|could be)\b/i, 'The wording is uncertain or asks a question.'],
  ['negated', /\b(?:no|not|never|neither|nor|none|den(?:y|ied|ies)|used to|dont|doesnt|didnt|isnt|arent|wasnt|werent|havent|hasnt|hadnt|cant|couldnt|wont|wouldnt|shouldnt)\b|\b\w+n['’]t\b|\b(?:fine|better|gone|okay|ok|good|fixed|resolved) now\b|\b(?:went|goes|gone) away\b/i, 'Negated or past-only wording needs your confirmation.'],
];

export const opts = { disable: new Set<string>(), threshold: 0.66, noAsserted: false, noReliefFilter: false };
const maxSourceLength = 120;

function getClauses(note: string) {
  // Keep “and” and “or” in the same clause so a negation can cover multiple symptoms.
  // Quotes disable the contrast split to avoid making attributed text appear first-person.
  const sentences: { text: string; index: number }[] = [];
  let sentenceStart = 0;
  let closingQuote: string | null = null;
  for (let index = 0; index < note.length; index += 1) {
    const character = note[index];
    if (closingQuote) {
      if (character === closingQuote) closingQuote = null;
      continue;
    }
    if (character === '"' || character === '“' || character === '‘') {
      closingQuote = character === '“' ? '”' : character === '‘' ? '’' : '"';
    } else if (/[.!?;\n]/.test(character)) {
      sentences.push({ text: note.slice(sentenceStart, index + Number(character === '?')), index: sentenceStart });
      sentenceStart = index + 1;
    }
  }
  sentences.push({ text: note.slice(sentenceStart), index: sentenceStart });
  return sentences.flatMap(match => {
    const sentence = match.text;
    const parts: { text: string; index: number }[] = [];
    let start = 0;
    if (!/["“”‘]/.test(sentence) && !sentence.includes('?') && !assertedNegations.some(([, pattern]) => pattern.test(sentence))) {
      for (const boundary of sentence.matchAll(/,?\s+\b(?:but|however)\b\s*,?\s+/gi)) {
        parts.push({ text: sentence.slice(start, boundary.index), index: start });
        start = boundary.index + boundary[0].length;
      }
    }
    parts.push({ text: sentence.slice(start), index: start });
    return parts.flatMap(part => {
      const source = part.text.trim();
      const start = match.index + part.index + part.text.length - part.text.trimStart().length;
      return source ? [{ source, start, end: start + source.length }] : [];
    });
  });
}

export const modelInfo = {
  version: '1.0',
  ...modelTraining,
  threshold: opts.threshold,
  classes: rules.length,
};

export function extractSymptoms(note: string, confirmed: readonly Detail[] = [], mode: ExtractionMode = 'hybrid'): ExtractionResult {
  const started = performance.now();
  const suggestions = new Map<SymptomKind, ExtractionSuggestion>();
  const abstentions: Abstention[] = [];
  const urgent: UrgentFlag[] = [];
  const crisis: UrgentFlag[] = [];
  for (const clause of getClauses(note)) {
    const asserted = opts.noAsserted ? [] : assertedNegations.filter(([, pattern]) => pattern.test(clause.source));
    const blocked = blockers.find(([code, pattern]) => !opts.disable.has(code) && !(code === 'negated' && asserted.length) && pattern.test(clause.source));
    const flag = { source: clause.source, start: clause.start, end: clause.end };
    if (crisisIndirect.test(clause.source) || (crisisDirect.test(clause.source) && blocked?.[0] !== 'negated')) crisis.push(flag);
    // A possible pregnancy is stated with a question or a maybe, so uncertainty does not hide it.
    if ((!blocked && urgentPattern.test(clause.source)) || ((!blocked || blocked[0] === 'uncertain') && urgentCombo.test(clause.source))) urgent.push({ source: clause.source, start: clause.start, end: clause.end });
    if (blocked) {
      abstentions.push({ ...clause, code: blocked[0], reason: blocked[2] });
      continue;
    }
    // When only an asserted negation lifted the blocker, emit just the kinds it asserts.
    const negated = asserted.length > 0 && blockers.find(([code]) => code === 'negated')![1].test(clause.source);
    const allowed = negated ? new Set<SymptomKind>(asserted.flatMap(([kind]) => kind === 'relief' ? [kind, 'pain' as const] : [kind])) : null;
    const ruleFinds = mode !== 'model' ? rules.filter(([kind]) => !allowed || allowed.has(kind)).flatMap(([kind, pattern]) => {
      const value = clause.source.match(pattern)?.[0];
      return value ? [{ ...clause, kind, value, method: 'rule' as const, score: null, evidence: [value] }] : [];
    }) : [];
    // Asserted negations are grammatically negative, so the model only sees them via rules.
    const modelAllowed = !asserted.length;
    const modelFinds = mode !== 'rules' && modelAllowed && clause.source.length <= maxSourceLength
      ? classify(clause.source).filter(candidate => candidate.score >= opts.threshold && candidate.evidence.length > 0)
          // The model has no polarity, so “ibuprofen helps” must not read as pain relief failing.
          .filter(candidate => opts.noReliefFilter || !(candidate.kind === 'relief' && /\b(?:helps?|helped|works?|worked)\b/i.test(clause.source)))
          .map(candidate => ({ ...clause, ...candidate, value: clause.source, method: 'model' as const }))
      : [];
    for (const candidate of [...ruleFinds, ...modelFinds]) {
      if (confirmed.some(detail => detail.kind === candidate.kind)) continue;
      const prior = suggestions.get(candidate.kind);
      if (!prior || (prior.method === 'model' && (candidate.method === 'rule' || (candidate.score ?? 0) > (prior.score ?? 0)))) {
        suggestions.set(candidate.kind, candidate);
      }
    }
    if (!ruleFinds.length && !modelFinds.length) {
      abstentions.push({ ...clause, code: 'low-evidence', reason: 'No category had enough text evidence.' });
    }
  }
  return {
    suggestions: [...suggestions.values()].sort((a, b) => a.start - b.start),
    abstentions,
    urgent,
    crisis,
    elapsedMs: performance.now() - started,
  };
}

type EvaluationRow = {
  id: string;
  note: string;
  slice: ChallengeSlice;
  expected: readonly SymptomKind[];
  predicted: SymptomKind[];
  abstentions: Abstention[];
  exact: boolean;
};

function summarize(rows: readonly EvaluationRow[]) {
  let tp = 0;
  let fp = 0;
  let fn = 0;
  for (const row of rows) {
    for (const prediction of row.predicted) row.expected.includes(prediction) ? tp += 1 : fp += 1;
    for (const expected of row.expected) if (!row.predicted.includes(expected)) fn += 1;
  }
  return {
    count: rows.length,
    precision: tp + fp ? tp / (tp + fp) : 0,
    recall: tp + fn ? tp / (tp + fn) : 0,
    f1: 2 * tp + fp + fn ? (2 * tp) / (2 * tp + fp + fn) : 0,
    tp,
    fp,
    fn,
    unsafeCases: rows.filter(row => (row.slice === 'unsupported' || row.slice === 'hard-negative') && row.predicted.length > 0).length,
    abstainedCases: rows.filter(row => row.predicted.length === 0).length,
    exactMatch: rows.length ? rows.filter(row => row.exact).length / rows.length : 0,
  };
}

function evaluateMode(mode: ExtractionMode, cases: readonly ChallengeCase[]) {
  const rows: EvaluationRow[] = cases.map(test => {
    const { suggestions, abstentions } = extractSymptoms(test.note, [], mode);
    const predicted = suggestions.map(suggestion => suggestion.kind);
    return { ...test, predicted, abstentions, exact: predicted.length === test.expected.length && test.expected.every(kind => predicted.includes(kind)) };
  });
  const sliceNames = [...new Set(cases.map(test => test.slice))];
  const slices = Object.fromEntries(sliceNames.map(name => [name, summarize(rows.filter(row => row.slice === name))])) as Record<string, ReturnType<typeof summarize>>;
  return { ...summarize(rows), slices, rows };
}

export function evaluateExtraction(set: EvaluationSet = 'development') {
  const cases = set === 'blind' ? blindCases2 : set === 'blind-1' ? blindCases : challengeCases;
  return {
    set,
    sampleCount: cases.length,
    modes: {
      rules: evaluateMode('rules', cases),
      model: evaluateMode('model', cases),
      hybrid: evaluateMode('hybrid', cases),
    },
  };
}
