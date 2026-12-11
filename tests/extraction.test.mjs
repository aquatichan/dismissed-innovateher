import assert from 'node:assert/strict';
import test from 'node:test';
import { challengeCases, evaluateExtraction, extractSymptoms, modelInfo } from '../src/extraction/index.ts';
import { trainingExamples } from '../src/extraction/corpus.ts';

test('hybrid extraction grounds every suggestion in the original note', () => {
  const note = '  I have deep aches in my tummy.\n It hurts to pee.';
  const result = extractSymptoms(note);
  const pain = result.suggestions.find(item => item.kind === 'pain');
  const bowel = result.suggestions.find(item => item.kind === 'bladder');
  assert.equal(pain?.method, 'model');
  assert.equal(bowel?.method, 'rule');
  assert.ok(pain.score > modelInfo.threshold);
  assert.equal(bowel.score, null);
  for (const { start, end, source, value, evidence } of result.suggestions) {
    assert.equal(note.slice(start, end), source);
    assert.ok(source.includes(value));
    assert.ok(evidence.every(cue => source.toLowerCase().includes(cue.toLowerCase())));
  }
});

test('all modes abstain on negated, historical, unclear and quoted clauses', () => {
  const note = 'No cramps or heavy bleeding. Maybe it hurts to pee? My mother texted “I have cramps. I miss school.”';
  for (const mode of ['rules', 'model', 'hybrid']) {
    const result = extractSymptoms(note, [], mode);
    assert.deepEqual(result.suggestions, []);
    assert.deepEqual(result.abstentions.map(item => item.code), ['negated', 'uncertain', 'quoted']);
    assert.ok(result.abstentions.every(item => note.slice(item.start, item.end) === item.source));
  }
  assert.deepEqual(extractSymptoms('I used to have heavy periods.').suggestions, []);
});

test('keeps a fresh assertion after a clear contrast and skips confirmed kinds', () => {
  const note = 'No pain when I pee, but I get cramps. I missed work.';
  assert.deepEqual(extractSymptoms(note).suggestions.map(result => result.kind), ['pain', 'impact']);
  assert.deepEqual(extractSymptoms(note, [{ kind: 'pain', value: 'Existing entry' }]).suggestions.map(result => result.kind), ['impact']);
});

test('synthetic evaluation reports comparable measured results and known misses', () => {
  const normalized = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const trainingNotes = new Set(trainingExamples.map(([note]) => normalized(note)));
  assert.ok(challengeCases.every(item => !trainingNotes.has(normalized(item.note))));
  const result = evaluateExtraction();
  assert.equal(result.sampleCount, challengeCases.length);
  assert.ok(result.modes.hybrid.f1 > result.modes.rules.f1);
  assert.ok(result.modes.hybrid.fn > 0);
  assert.ok(result.modes.hybrid.fp > 0);
  assert.equal(result.modes.hybrid.unsafeCases, 0);
  assert.equal(result.modes.hybrid.slices.unsupported.count, 14);
  assert.ok(result.modes.hybrid.rows.every(row => row.exact === (
    row.expected.length === row.predicted.length && row.expected.every(expected => row.predicted.includes(expected))
  )));
});

test('request client provides the same results when a worker is unavailable', async () => {
  const { requestExtraction, requestEvaluation } = await import('../src/extraction/client.ts');
  const note = 'I have deep aches in my tummy. My period varies every month.';
  const result = await requestExtraction(note);
  assert.deepEqual(result.suggestions, extractSymptoms(note).suggestions);
  assert.deepEqual(await requestEvaluation(), evaluateExtraction());
});

test('blind set is frozen: module matches the hashed JSON and stays separate from training and development', async () => {
  const { readFileSync } = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const raw = readFileSync(new URL('../src/extraction/blind-cases.json', import.meta.url));
  assert.equal(createHash('sha256').update(raw).digest('hex'), 'da79d29fefa70b78252a00129c960b2a853891966fc8f67b901b996e7a00d55e');
  const { blindCases } = await import('../src/extraction/blind.ts');
  assert.deepEqual(blindCases, JSON.parse(raw.toString()));
  const normalized = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const seen = new Set([...trainingExamples.map(([note]) => normalized(note)), ...challengeCases.map(item => normalized(item.note))]);
  assert.ok(blindCases.every(item => !seen.has(normalized(item.note))));
  assert.equal(evaluateExtraction('blind-1').sampleCount, 72);
});

test('blind set 2 is frozen, hashed and disjoint from every earlier set', async () => {
  const { readFileSync } = await import('node:fs');
  const { createHash } = await import('node:crypto');
  const raw = readFileSync(new URL('../src/extraction/blind-cases-2.json', import.meta.url));
  assert.equal(createHash('sha256').update(raw).digest('hex'), '5327752b82c3987530eaa315246fbdd2bb5f1a6fe747d40cf7c5484919fc8511');
  const { blindCases2 } = await import('../src/extraction/blind2.ts');
  const { blindCases } = await import('../src/extraction/blind.ts');
  assert.deepEqual(blindCases2, JSON.parse(raw.toString()));
  const normalized = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const seen = new Set([...trainingExamples, ...challengeCases.map(item => [item.note]), ...blindCases.map(item => [item.note])].map(([note]) => normalized(note)));
  assert.ok(blindCases2.every(item => !seen.has(normalized(item.note))));
  assert.equal(evaluateExtraction('blind').sampleCount, 80);
});
