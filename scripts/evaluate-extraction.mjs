import { evaluateExtraction, modelInfo } from '../src/extraction/index.ts';

const report = evaluateExtraction();
if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ model: modelInfo, ...report }, null, 2));
} else {
  const percentage = value => (value * 100).toFixed(1) + '%';
  console.log(modelInfo.algorithm + ' · ' + modelInfo.examples + ' synthetic training snippets · ' + report.sampleCount + ' held-out synthetic cases');
  console.table(Object.fromEntries(Object.entries(report.modes).map(([name, row]) => [name, {
    precision: percentage(row.precision),
    recall: percentage(row.recall),
    F1: percentage(row.f1),
    FP: row.fp,
    FN: row.fn,
    unsupportedEmissions: row.unsafeCases,
  }])));
}
