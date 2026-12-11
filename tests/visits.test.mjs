import assert from 'node:assert/strict';
import test from 'node:test';
import { exampleVisits, parseVisits, summarizeVisits, visitBriefLines } from '../src/visitLog.ts';

test('visit summary counts dismissals and treatments that did not help', () => {
  const summary = summarizeVisits(exampleVisits);
  assert.equal(summary.count, 3);
  assert.equal(summary.toldNormal, 3);
  assert.deepEqual(summary.notWorking, ['Painkillers', 'The pill or hormones']);
  assert.equal(summary.suggestReferralQuestion, true);
  const referred = summarizeVisits([...exampleVisits, { date: '2026-11-20', who: 'GP or doctor', heard: [], said: '', tried: ['Referral'], outcome: 'Too early to tell', next: '' }]);
  assert.equal(referred.suggestReferralQuestion, false);
});

test('brief lines state facts only and keep the latest three visits', () => {
  const lines = visitBriefLines(exampleVisits);
  assert.match(lines[0], /^3 previous visits about these symptoms since/);
  assert.equal(lines.filter(line => / · /.test(line) && !line.startsWith('3 previous')).length, 3);
  assert.equal(lines.at(-1), 'Tried without enough improvement: painkillers, the pill or hormones.');
  assert.ok(lines.every(line => !/NICE|referral/i.test(line)));
  assert.deepEqual(visitBriefLines([]), []);
});

test('stored visits are validated', () => {
  assert.deepEqual(parseVisits(undefined), []);
  assert.deepEqual(parseVisits(exampleVisits), exampleVisits);
  assert.equal(parseVisits([{ ...exampleVisits[0], heard: ['made-up'] }]), null);
  assert.equal(parseVisits([{ ...exampleVisits[0], date: '2026-02-31' }]), null);
  assert.equal(parseVisits([{ ...exampleVisits[0], said: 'x'.repeat(141) }]), null);
});

test('support notes never repeat until every note has been shown', async () => {
  const { createNoteBag, supportNotes } = await import('../src/supportNotes.ts');
  const next = createNoteBag();
  const first = Array.from({ length: supportNotes.length }, next);
  assert.equal(new Set(first).size, supportNotes.length);
  const second = next();
  assert.notEqual(second, first.at(-1));
  assert.ok(supportNotes.length >= 40);
});
