import fs from 'node:fs';
import { sets, kinds, predictAll, counts, prf, reset, opts, extractSymptoms, rng, pct, wilson } from './common.mjs';
import { trainingExamples } from '../../src/extraction/corpus.ts';

const out = {};
const modes = ['rules', 'model', 'hybrid'];
const r4 = x => Math.round(x * 10000) / 10000;

// 1. headline metrics
reset();
const P = {}; // P[set][mode] = preds
out.headline = {};
for (const [s, cases] of Object.entries(sets)) {
  P[s] = {}; out.headline[s] = { n: cases.length, positives: cases.reduce((a, c) => a + c.expected.length, 0), distractorCases: cases.filter(c => !c.expected.length).length };
  for (const m of modes) { P[s][m] = predictAll(cases, m); const c = counts(cases, P[s][m]); out.headline[s][m] = { ...c, ...Object.fromEntries(Object.entries(prf(c)).map(([k, v]) => [k, r4(v)])) }; }
}

// 2. paired bootstrap over cases
function boot(s, B = 10000, seed = 20261212) {
  const cases = sets[s], n = cases.length, rand = rng(seed);
  const stat = {}; for (const m of modes) stat[m] = { p: [], r: [], f1: [] };
  const diffs = { 'hybrid-rules': [], 'hybrid-model': [], 'rules-model': [] };
  for (let b = 0; b < B; b++) {
    const idx = Array.from({ length: n }, () => Math.floor(rand() * n));
    const f = {};
    for (const m of modes) { const c = counts(cases, P[s][m], idx); const x = prf(c); stat[m].p.push(x.p); stat[m].r.push(x.r); stat[m].f1.push(x.f1); f[m] = x.f1; }
    diffs['hybrid-rules'].push(f.hybrid - f.rules); diffs['hybrid-model'].push(f.hybrid - f.model); diffs['rules-model'].push(f.rules - f.model);
  }
  const ci = a => { const t = [...a].sort((x, y) => x - y); return [r4(pct(t, 0.025)), r4(pct(t, 0.975))]; };
  return { B, seed, ci: Object.fromEntries(modes.map(m => [m, { p: ci(stat[m].p), r: ci(stat[m].r), f1: ci(stat[m].f1) }])),
    diff: Object.fromEntries(Object.entries(diffs).map(([k, v]) => [k, { ci: ci(v), probPositive: r4(v.filter(x => x > 0).length / v.length) }])) };
}
out.bootstrap = { blind2: boot('blind2'), blind1: boot('blind1'), development: boot('development') };

// 3. slices and distractor emission
out.slices = {};
for (const s of Object.keys(sets)) {
  const cases = sets[s]; out.slices[s] = {};
  for (const sl of [...new Set(cases.map(c => c.slice))]) {
    const idx = cases.map((c, i) => c.slice === sl ? i : -1).filter(i => i >= 0);
    out.slices[s][sl] = { n: idx.length };
    for (const m of modes) {
      const c = counts(cases, P[s][m], idx);
      out.slices[s][sl][m] = { tp: c.tp, fp: c.fp, fn: c.fn, emitted: idx.filter(i => P[s][m][i].size > 0).length, exact: idx.filter(i => P[s][m][i].size === cases[i].expected.length && cases[i].expected.every(k => P[s][m][i].has(k))).length };
    }
  }
}
out.distractor = {};
for (const s of Object.keys(sets)) {
  const cases = sets[s]; out.distractor[s] = {};
  for (const grp of [['all-empty-label', c => !c.expected.length], ['hard-negative', c => c.slice === 'hard-negative' || c.slice === 'unsupported'], ['control', c => c.slice === 'control']]) {
    const idx = cases.map((c, i) => grp[1](c) ? i : -1).filter(i => i >= 0);
    out.distractor[s][grp[0]] = { n: idx.length };
    for (const m of modes) { const k = idx.filter(i => P[s][m][i].size > 0).length; out.distractor[s][grp[0]][m] = { emitted: k, rate: r4(idx.length ? k / idx.length : 0), wilson95: wilson(k, idx.length).map(r4) }; }
  }
}

// 4. per-category (blind2 and pooled blind1+blind2)
function perCat(list) {
  const res = {};
  for (const k of kinds) {
    res[k] = {};
    for (const m of modes) {
      let tp = 0, fp = 0, fn = 0;
      for (const [s] of list) { const cases = sets[s]; cases.forEach((c, i) => { const e = c.expected.includes(k), p = P[s][m][i].has(k); if (e && p) tp++; else if (!e && p) fp++; else if (e && !p) fn++; }); }
      res[k][m] = { tp, fp, fn, support: tp + fn, recall: r4(tp + fn ? tp / (tp + fn) : 0), precision: r4(tp + fp ? tp / (tp + fp) : 0) };
    }
  }
  return res;
}
out.perCategory = { blind2: perCat([['blind2']]), blind1: perCat([['blind1']]), development: perCat([['development']]) };

// 5. ablations of the context blockers
const ablations = [['none', () => {}], ['no-quoted', () => opts.disable.add('quoted')], ['no-other-person', () => opts.disable.add('other-person')], ['no-hypothetical', () => opts.disable.add('hypothetical')], ['no-uncertain', () => opts.disable.add('uncertain')], ['no-negated', () => opts.disable.add('negated')], ['no-asserted-negation-lift', () => { opts.noAsserted = true; }], ['no-relief-polarity-filter', () => { opts.noReliefFilter = true; }], ['no-blockers-at-all', () => ['quoted', 'other-person', 'hypothetical', 'uncertain', 'negated'].forEach(x => opts.disable.add(x))]];
out.ablation = {};
for (const [name, apply] of ablations) {
  reset(); apply(); out.ablation[name] = {};
  for (const s of Object.keys(sets)) for (const m of ['rules', 'hybrid']) {
    const pr = predictAll(sets[s], m), c = counts(sets[s], pr);
    out.ablation[name][s + ':' + m] = { tp: c.tp, fp: c.fp, fn: c.fn, f1: r4(prf(c).f1), precision: r4(prf(c).p), recall: r4(prf(c).r), distractorEmit: c.distractorEmit, distractors: c.distractors };
  }
}
reset();

// 6. threshold sweep (sensitivity only; blind sets are not used for tuning)
out.threshold = {};
for (const t of [0.4, 0.5, 0.6, 0.66, 0.7, 0.8, 0.9]) {
  reset(); opts.threshold = t; out.threshold[t] = {};
  for (const s of Object.keys(sets)) for (const m of ['model', 'hybrid']) { const c = counts(sets[s], predictAll(sets[s], m)); out.threshold[t][s + ':' + m] = { tp: c.tp, fp: c.fp, fn: c.fn, f1: r4(prf(c).f1), p: r4(prf(c).p), r: r4(prf(c).r) }; }
}
reset();

// 7. lexical overlap with the training corpus
const tok = t => (t.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) ?? []);
const grams = t => { const w = tok(t); return new Set([...w, ...w.slice(1).map((x, i) => w[i] + ' ' + x)]); };
const jac = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };
const trainG = trainingExamples.map(([t]) => grams(t));
const vocab = new Set(trainingExamples.flatMap(([t]) => tok(t)));
const median = a => { const t = [...a].sort((x, y) => x - y); return pct(t, 0.5); };
out.overlap = { trainingExamples: trainingExamples.length, trainingVocabulary: vocab.size };
for (const [s, cases] of Object.entries(sets)) {
  const nearest = cases.map(c => Math.max(...trainG.map(g => jac(grams(c.note), g))));
  const toks = cases.flatMap(c => tok(c.note)); const oov = toks.filter(t => !vocab.has(t)).length;
  out.overlap[s] = { medianNearestJaccard: r4(median(nearest)), maxNearestJaccard: r4(Math.max(...nearest)), meanNearestJaccard: r4(nearest.reduce((a, b) => a + b, 0) / nearest.length), oovTokenRate: r4(oov / toks.length), meanTokens: r4(toks.length / cases.length), over05: nearest.filter(x => x >= 0.5).length };
}
// cross-set near duplicates
const setG = Object.fromEntries(Object.entries(sets).map(([s, cs]) => [s, cs.map(c => grams(c.note))]));
const cross = {};
for (const a of ['blind2', 'blind1']) for (const b of ['development', 'blind1']) if (a !== b) { const m = setG[a].map(g => Math.max(...setG[b].map(h => jac(g, h)))); cross[a + '->' + b] = { median: r4(median(m)), max: r4(Math.max(...m)), over05: m.filter(x => x >= 0.5).length }; }
out.overlap.crossSet = cross;

// 8. complementarity of model on top of rules
out.complementarity = {};
for (const s of Object.keys(sets)) {
  const cases = sets[s]; let addedTp = 0, addedFp = 0, lostTp = 0;
  cases.forEach((c, i) => { for (const k of P[s].hybrid[i]) if (!P[s].rules[i].has(k)) (c.expected.includes(k) ? addedTp++ : addedFp++); for (const k of P[s].rules[i]) if (!P[s].hybrid[i].has(k) && c.expected.includes(k)) lostTp++; });
  const methodCount = { rule: 0, model: 0 };
  out.complementarity[s] = { modelAddedTp: addedTp, modelAddedFp: addedFp, ruleTpLostInHybrid: lostTp };
}

// 9. error lists for blind2 hybrid
out.errors = {};
for (const s of ['blind2', 'blind1']) {
  out.errors[s] = { fp: [], fn: [] };
  sets[s].forEach((c, i) => {
    const pred = [...P[s].hybrid[i]]; const r = extractSymptoms(c.note, [], 'hybrid');
    for (const k of pred) if (!c.expected.includes(k)) out.errors[s].fp.push({ id: c.id, slice: c.slice, kind: k, method: r.suggestions.find(x => x.kind === k)?.method, note: c.note, expected: c.expected });
    for (const k of c.expected) if (!P[s].hybrid[i].has(k)) out.errors[s].fn.push({ id: c.id, slice: c.slice, kind: k, note: c.note, expected: c.expected, abstained: r.abstentions.map(a => a.code) });
  });
}
// 10. rule vs model method attribution of true positives (blind sets)
out.attribution = {};
for (const s of Object.keys(sets)) { let rule = 0, model = 0, ruleFp = 0, modelFp = 0; sets[s].forEach(c => { for (const x of extractSymptoms(c.note, [], 'hybrid').suggestions) { const ok = c.expected.includes(x.kind); if (x.method === 'rule') ok ? rule++ : ruleFp++; else ok ? model++ : modelFp++; } }); out.attribution[s] = { ruleTp: rule, modelTp: model, ruleFp, modelFp }; }

fs.writeFileSync('results.json', JSON.stringify(out, null, 1));
console.log('ok');
