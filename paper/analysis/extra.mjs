import fs from 'node:fs';
import { cycleRange, pmosChecklist } from '../../src/patternRules.ts';
import { dismissals, clinicalReading } from '../../src/dismissals.ts';
import { supportNotes } from '../../src/supportNotes.ts';
const out = {};
// cycle-length conformance against adolescent guideline Table 4 (1 to <3y: <21 or >45; 3y+: <21 or >35; >90 any cycle from 1 year; normal in first year)
const guideline = (years, len) => years < 1 ? false : (len > 90 || len < 21 || (years < 3 ? len > 45 : len > 35));
const app = (years, len) => { const r = cycleRange(years); return r ? (len < r.min || len > r.max || len > 90) : false; };
let total = 0, mismatches = [];
for (const years of [0, 0.5, 0.99, 1, 2, 2.99, 3, 5, 7.9, 8, 12]) for (const len of [10, 20, 21, 28, 35, 36, 40, 45, 46, 60, 90, 91, 120]) { total++; if (guideline(years, len) !== app(years, len)) mismatches.push({ years, len, guideline: guideline(years, len), app: app(years, len) }); }
out.cycleConformance = { grid: total, mismatches };
// readability (Flesch-Kincaid grade, heuristic syllables)
const syl = w => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (!w) return 0; if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); const m = w.match(/[aeiouy]{1,2}/g); return Math.max(1, m ? m.length : 1); };
const fk = text => { const s = (text.match(/[^.!?]+[.!?]+/g) ?? [text]).length; const words = text.match(/[A-Za-z’']+/g) ?? []; const sy = words.reduce((a, w) => a + syl(w), 0); return 0.39 * words.length / s + 11.8 * sy / words.length - 15.59; };
const gr = arr => { const g = arr.map(fk); const t = [...g].sort((a, b) => a - b); return { n: g.length, mean: +(g.reduce((a, b) => a + b, 0) / g.length).toFixed(2), median: +t[Math.floor(t.length / 2)].toFixed(2), min: +t[0].toFixed(2), max: +t[t.length - 1].toFixed(2) }; };
const notes = Array.isArray(supportNotes) ? supportNotes : Object.values(supportNotes);
out.readability = { dismissalAnswers: gr(dismissals.map(d => d.answer)), dismissalQuestions: gr(dismissals.map(d => d.ask)), clinicalReadingPhrases: gr(Object.values(clinicalReading).map(c => c.reads)), supportNotes: gr(notes.map(n => typeof n === 'string' ? n : n.text ?? JSON.stringify(n))) };
out.dismissals = { cards: dismissals.length, withSources: dismissals.filter(d => d.sources.length).length, maxAskLen: Math.max(...dismissals.map(d => d.ask.length)), distinctSources: [...new Set(dismissals.flatMap(d => d.sources.map(s => s.label)))].length, supportNotes: notes.length };
fs.writeFileSync('extra.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out));
