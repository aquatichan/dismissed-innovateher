import { evaluateExtraction, modelInfo } from '../src/extraction/index.ts';

const set = process.argv.includes('--blind') ? 'blind' : 'development';
const report = evaluateExtraction(set);
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ model: modelInfo, ...report }, null, 2));
} else {
  const percentage = value => (value * 100).toFixed(1) + '%';
  console.log(modelInfo.algorithm + ' · ' + modelInfo.examples + ' synthetic training snippets · ' + report.sampleCount + (set === 'blind' ? ' blind held-out cases (frozen, written without seeing the model)' : ' development cases (seen during building)'));
  console.table(Object.fromEntries(Object.entries(report.modes).map(([name, row]) => [name, {
    precision: percentage(row.precision),
    recall: percentage(row.recall),
    F1: percentage(row.f1),
    FP: row.fp,
    FN: row.fn,
    unsupportedEmissions: row.unsafeCases,
  }])));
}
