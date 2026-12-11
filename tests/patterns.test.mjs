import assert from 'node:assert/strict';
import test from 'node:test';
import { cycleLengths, cycleRange, findPatterns, pmosChecklist, yearsSinceFirstPeriod, chartPoints } from '../src/patternRules.ts';
import { exampleDiary } from '../src/model.ts';
import { extractSymptoms } from '../src/extraction/index.ts';

const day = (date, cycleDay, extra = {}) => ({ date, cycleDay, pain: null, bleeding: '', bowel: '', impact: '', ...extra });

test('irregular-cycle thresholds follow the 2023 guideline by years since first period', () => {
  assert.equal(cycleRange(0.5), null);
  assert.deepEqual(cycleRange(2), { min: 21, max: 45 });
  assert.deepEqual(cycleRange(5), { min: 21, max: 35 });
  assert.deepEqual(cycleRange(null), { min: 21, max: 35 });
  assert.equal(yearsSinceFirstPeriod('about 4 years'), 4);
  assert.equal(yearsSinceFirstPeriod('not sure'), null);
});

test('cycle lengths come from inferred period starts and drive the checklist', () => {
  const diary = [day('2026-01-01', 1), day('2026-02-10', 3), day('2026-03-31', 1)];
  assert.deepEqual(cycleLengths(diary).map(item => item.length), [38, 51]);
  const teen = pmosChecklist({ details: [], answers: { firstPeriod: '2' }, diary });
  assert.equal(teen.stage, 'adolescent');
  assert.equal(teen.criteria.find(item => item.id === 'cycle').state, 'reported');
  assert.equal(teen.criteria.find(item => item.id === 'ovary').state, 'not-used');
  const adult = pmosChecklist({ details: [], answers: { firstPeriod: '12' }, diary: [day('2026-01-01', 1), day('2026-01-30', 1)] });
  assert.equal(adult.criteria.find(item => item.id === 'cycle').state, 'not-reported');
  assert.equal(adult.criteria.find(item => item.id === 'ovary').state, 'needs-clinician');
  assert.ok(!/diagnos(?:is|ed) with/i.test(adult.summary));
});

test('the fictional persona surfaces bowel pain and daily impact with evidence, never a score', () => {
  const patterns = findPatterns({ details: [], answers: { school: 'Left soccer practice early' }, diary: exampleDiary });
  const ids = patterns.map(item => item.id);
  assert.ok(ids.includes('pain-impact') && ids.includes('bowel') && ids.includes('heavy'));
  assert.ok(!ids.includes('cycle'), 'regular logged cycles should not flag irregularity');
  for (const pattern of patterns) {
    assert.ok(pattern.evidence.length > 0 && pattern.sources.length > 0);
    assert.ok(!/%|probability|risk score/i.test(pattern.title + pattern.evidence.join(' ')));
  }
  assert.ok(chartPoints(exampleDiary).length === 24);
});

test('“no” answers in guided history do not create patterns', () => {
  const patterns = findPatterns({ details: [], answers: { bowelPain: 'No', sexPain: 'not applicable', cysts: 'never' }, diary: [] });
  assert.deepEqual(patterns, []);
});

test('extractor keeps symptoms phrased as negations and flags urgent wording', () => {
  assert.deepEqual(extractSymptoms('I have not had a period since August.').suggestions.map(item => item.kind), ['cycle']);
  assert.deepEqual(extractSymptoms('I take ibuprofen but it doesn’t help.').suggestions.map(item => item.kind), ['relief']);
  assert.deepEqual(extractSymptoms('My sister says painkillers don’t help her.').suggestions, []);
  assert.deepEqual(extractSymptoms('I get stabbing pain during sex.').suggestions.map(item => item.kind), ['sex']);
  assert.equal(extractSymptoms('I passed out at school from period pain.').urgent.length, 1);
  assert.equal(extractSymptoms('My friend passed out at practice.').urgent.length, 0);
});

test('every dismissal card is sourced and its question fits a brief question field', async () => {
  const { dismissals, clinicalReading } = await import('../src/dismissals.ts');
  const { questionLimit, symptomKinds } = await import('../src/model.ts');
  for (const item of dismissals) {
    assert.ok(item.sources.length > 0, item.id);
    assert.ok(item.ask.length <= questionLimit, item.id + ' ask is ' + item.ask.length + ' chars');
  }
  assert.deepEqual(Object.keys(clinicalReading).sort(), symptomKinds.map(kind => kind.id).sort());
});

test('extractor holes found in the last scan stay closed', () => {
  const kinds = note => extractSymptoms(note).suggestions.map(item => item.kind);
  // “helps” must not become pain relief failing
  assert.ok(!kinds('I get really bad cramps but ibuprofen helps').includes('relief'));
  // can't-do-an-activity is daily impact, not an abstention
  assert.ok(kinds('cramps so bad i cant do gym').includes('impact'));
  // attributed to a source, or already resolved: held back
  assert.deepEqual(kinds('tiktok says endo causes pain during sex'), []);
  assert.deepEqual(kinds('my cramps are fine now'), []);
  assert.ok(kinds('periods are 2 weeks late and i have pain on one side').includes('cycle'));
  assert.ok(kinds('my periods are so painful').includes('pain'));
  // urgent: fever or possible pregnancy with pain, even when phrased as a question
  assert.equal(extractSymptoms('cramps and a fever of 39').urgent.length, 1);
  assert.equal(extractSymptoms('could i be pregnant and have sharp pain on one side?').urgent.length, 1);
  assert.equal(extractSymptoms('I am not pregnant but my cramps hurt').urgent.length, 0);
  // crisis wording gets support lines, negated wording does not
  assert.equal(extractSymptoms('i feel like hurting myself').crisis.length, 1);
  assert.equal(extractSymptoms('I dont want to be here anymore').crisis.length, 1);
  assert.equal(extractSymptoms('I dont want to hurt myself').crisis.length, 0);
});
