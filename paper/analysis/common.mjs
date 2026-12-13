import { extractSymptoms, opts } from './variant.ts';
import { challengeCases } from '../../src/extraction/corpus.ts';
import { blindCases } from '../../src/extraction/blind.ts';
import { blindCases2 } from '../../src/extraction/blind2.ts';
export { extractSymptoms, opts, challengeCases, blindCases, blindCases2 };
export const sets = { development: challengeCases, blind1: blindCases, blind2: blindCases2 };
export const kinds = ['pain','timing','bleeding','bowel','bladder','sex','relief','impact','cycle','androgen'];
export function reset() { opts.disable = new Set(); opts.threshold = 0.66; opts.noAsserted = false; opts.noReliefFilter = false; }
// predictions[caseIndex] = Set of kinds
export function predictAll(cases, mode) {
  return cases.map(c => new Set(extractSymptoms(c.note, [], mode).suggestions.map(s => s.kind)));
}
export function counts(cases, preds, idx = cases.map((_, i) => i)) {
  let tp = 0, fp = 0, fn = 0, unsafe = 0, distractors = 0, distractorEmit = 0;
  for (const i of idx) {
    const exp = new Set(cases[i].expected), p = preds[i];
    for (const k of p) exp.has(k) ? tp++ : fp++;
    for (const k of exp) if (!p.has(k)) fn++;
    if (exp.size === 0) { distractors++; if (p.size > 0) distractorEmit++; }
  }
  return { tp, fp, fn, distractors, distractorEmit };
}
export const prf = ({ tp, fp, fn }) => ({ p: tp + fp ? tp / (tp + fp) : 0, r: tp + fn ? tp / (tp + fn) : 0, f1: 2 * tp + fp + fn ? 2 * tp / (2 * tp + fp + fn) : 0 });
// seeded RNG
export function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(1664525, s) + 1013904223) >>> 0; return s / 4294967296; }; }
export function pct(sorted, q) { const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); }
export function wilson(k, n, z = 1.96) { if (!n) return [0, 0]; const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - m) / d, (c + m) / d]; }
