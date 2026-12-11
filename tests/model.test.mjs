import assert from 'node:assert/strict';
import test from 'node:test';
import { exampleNote, saveEntry, suggestDetails } from '../src/model.ts';

test('suggests familiar wording and attaches the source clause', () => {
  const suggestions = suggestDetails(exampleNote, []);
  assert.deepEqual(suggestions.map(item => item.kind), ['pain', 'timing', 'bowel', 'impact']);
  assert.equal(suggestions.find(item => item.kind === 'bowel').source, 'It hurts to poop on my period');
});

test('leaves negated, uncertain and hypothetical phrases for manual entry', () => {
  const note = "I didn't have cramps or heavy bleeding. Maybe I missed school? I have pelvic pain.";
  assert.deepEqual(suggestDetails(note, []).map(item => item.kind), ['pain']);
  assert.equal(suggestDetails('No cramps and heavy bleeding.', []).length, 0);
});

test('skips confirmed categories and handles blank notes', () => {
  assert.deepEqual(suggestDetails(' ', []), []);
  assert.deepEqual(suggestDetails('Cramps.', [{ kind: 'pain', value: 'Period cramps' }]), []);
});

test('orders observations without filling gaps and preserves explicit zero', () => {
  const first = { date: '2026-11-06', pain: 0, cycleDay: 1, bleeding: '', bowel: '', impact: '' };
  const later = { ...first, date: '2026-11-09', pain: null };
  assert.deepEqual(saveEntry([later], first, null), [first, later]);
  const edited = { ...later, date: '2026-11-10' };
  assert.deepEqual(saveEntry([first, later], edited, later.date), [first, edited]);
});
