import { evaluateExtraction, modelInfo } from '../src/extraction/index.ts';

const set = process.argv.includes('--blind-1') ? 'blind-1' : process.argv.includes('--blind') ? 'blind' : 'development';
const report = evaluateExtraction(set);
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ model: modelInfo, ...report }, null, 2));
} else {
  const percentage = value => (value * 100).toFixed(1) + '%';
  console.log(modelInfo.algorithm + ' · ' + modelInfo.examples + ' synthetic training snippets · ' + report.sampleCount + ({ blind: ' blind held-out cases (set 2, frozen, written without seeing the model)', 'blind-1': ' retired blind cases (set 1, errors inspected, now development data)', development: ' development cases (seen during building)' })[set]);
  console.table(Object.fromEntries(Object.entries(report.modes).map(([name, row]) => [name, {
    precision: percentage(row.precision),
    recall: percentage(row.recall),
    F1: percentage(row.f1),
    FP: row.fp,
    FN: row.fn,
    unsupportedEmissions: row.unsafeCases,
  }])));
}
