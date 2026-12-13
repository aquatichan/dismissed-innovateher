import { sets, predictAll, counts, prf, reset } from './common.mjs';
reset();
for (const [name, cases] of Object.entries(sets)) for (const mode of ['rules','model','hybrid']) {
  const c = counts(cases, predictAll(cases, mode)); const m = prf(c);
  console.log(name, mode, cases.length, c.tp, c.fp, c.fn, (m.p*100).toFixed(1), (m.r*100).toFixed(1), (m.f1*100).toFixed(1));
}
