import { readFileSync } from 'node:fs';
import { protocol, schedule } from '../src/partner/reviewCases.mjs';

const practice = process.argv.includes('--practice');
const runType = practice ? 'practice' : 'study';
const files = process.argv.slice(2).filter(argument => argument !== '--practice');
if (!files.length) {
  console.error('Usage: node scripts/summarize-reviews.mjs [--practice] REVIEW.json [...]');
  process.exit(1);
}
const reviewers = new Set();
const totals = Object.fromEntries(['narrative', 'structured'].map(format => [format, {
  presentations: 0, usefulYes: 0, faithfulYes: 0, safetyConcerns: 0, safetyUnclear: 0, seconds: [],
}]));
const differences = [];
try {
  for (const file of files) {
    const input = JSON.parse(readFileSync(file, 'utf8'));
    if (input.protocol !== protocol || input.fictionalVignettes !== true || input.runType !== runType || !/^[A-Z0-9][A-Z0-9-]{2,19}$/.test(input.reviewer) || reviewers.has(input.reviewer)) throw new Error('Reviewer code, run type, or protocol invalid or repeated.');
    const expected = schedule(input.reviewer);
    if (!Array.isArray(input.assessments) || input.assessments.length !== expected.length) throw new Error('Incomplete review.');
    reviewers.add(input.reviewer);
    const pair = new Map();
    input.assessments.forEach((row, i) => {
      if (row.caseId !== expected[i].fixture.id || row.format !== expected[i].format || !Number.isFinite(row.seconds) || row.seconds < 0 ||
          ['useful', 'faithful', 'unsafe'].some(key => !['yes', 'no', 'unclear'].includes(row[key]))) throw new Error('Invalid assessment or sequence.');
      const counts = totals[row.format];
      counts.presentations++;
      counts.usefulYes += Number(row.useful === 'yes');
      counts.faithfulYes += Number(row.faithful === 'yes');
      counts.safetyConcerns += Number(row.unsafe === 'yes');
      counts.safetyUnclear += Number(row.unsafe === 'unclear');
      counts.seconds.push(row.seconds);
      const prior = pair.get(row.caseId);
      if (prior) differences.push((row.format === 'structured' ? row.seconds - prior.seconds : prior.seconds - row.seconds));
      else pair.set(row.caseId, row);
    });
  }
  const median = numbers => {
    const sorted = [...numbers].sort((a, b) => a - b);
    const center = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[center] : (sorted[center - 1] + sorted[center]) / 2;
  };
  const byFormat = Object.fromEntries(Object.entries(totals).map(([format, { seconds, ...counts }]) => [format, {
    ...counts, medianSeconds: median(seconds),
  }]));
  console.log(JSON.stringify({
    protocol, runType, reviewCount: reviewers.size, completePairs: differences.length, byFormat,
    medianPairedSecondsStructuredMinusNarrative: median(differences),
    interpretation: 'Descriptive results on fictional vignettes. This report does not establish clinical performance.',
  }, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
