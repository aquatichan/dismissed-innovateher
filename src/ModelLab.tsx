import { useEffect, useState } from 'react';
import { Activity, Braces, FlaskConical, Layers3, ShieldCheck } from 'lucide-react';
import { blindCases, blindCases2, challengeCases, evaluateExtraction, modelInfo, type EvaluationSet, type ExtractionMode } from './extraction/index';
import { requestEvaluation } from './extraction/client';
import { symptomKinds } from './model';

const modes: { id: ExtractionMode; name: string }[] = [
  { id: 'rules', name: 'Rules only' }, { id: 'model', name: 'Model only' }, { id: 'hybrid', name: 'Hybrid' },
];
const pct = (n: number) => (n * 100).toFixed(1) + '%';
const category = (id: string) => symptomKinds.find(item => item.id === id)?.label ?? id;

export function ModelLab({ onTry }: { onTry: (note: string) => void }) {
  const [report, setReport] = useState<ReturnType<typeof evaluateExtraction>>();
  const [mode, setMode] = useState<ExtractionMode>('hybrid');
  const [errorsOnly, setErrorsOnly] = useState(true);
  const [slice, setSlice] = useState('all');
  const [set, setSet] = useState<EvaluationSet>('blind');

  useEffect(() => {
    let active = true;
    setReport(undefined);
    setSlice('all');
    requestEvaluation(set).then(result => { if (active) setReport(result); });
    return () => { active = false; };
  }, [set]);

  return <div className="editing-column">
    <section className="card lab-intro">
      <div className="card-heading"><div>
        <h2>How the AI reads a note</h2><p>Compare three extractors on {blindCases2.length} blind notes written without seeing the model, or on notes that were used while building it.</p>
      </div></div>
      <div className="pipeline">
        <div><Braces size={17} /><strong>Segment</strong><span>Keep literal text spans and their offsets.</span></div>
        <div><ShieldCheck size={17} /><strong>Abstain</strong><span>Hold back uncertain, negated and attributed text.</span></div>
        <div><Layers3 size={17} /><strong>Classify</strong><span>Combine phrase rules with a trained local model.</span></div>
        <div><Activity size={17} /><strong>Confirm</strong><span>Require a person to approve every suggested field.</span></div>
      </div>
      <p className="research-note">{modelInfo.algorithm} with {modelInfo.features}. Trained on {modelInfo.examples} synthetic snippets across {modelInfo.classes} labels for {modelInfo.epochs} epochs. Model emission threshold {modelInfo.threshold}. Scores rank extraction evidence.</p>
    </section>
    <section className="card model-results">
      <div className="card-heading"><div><h2>Extraction results</h2><p>{set === 'blind' ? 'Blind held-out set 2, frozen before its first run. This is the number to quote.' : set === 'blind-1' ? 'Blind set 1 was run once, then its mistakes were studied, so it now counts as development data.' : 'Development set. Some cue words were chosen after seeing these notes, so scores are optimistic.'} Micro-averaged across labels.</p></div></div>
      <div className="research-nav" role="group" aria-label="Evaluation set">
        <button type="button" aria-current={set === 'blind' ? 'page' : undefined} onClick={() => setSet('blind')}>Blind held-out · {blindCases2.length}</button>
        <button type="button" aria-current={set === 'blind-1' ? 'page' : undefined} onClick={() => setSet('blind-1')}>Retired blind set 1 · {blindCases.length}</button>
        <button type="button" aria-current={set === 'development' ? 'page' : undefined} onClick={() => setSet('development')}>Development · {challengeCases.length}</button>
      </div>
      {report ? <>
        <div className="month-summary"><table>
          <thead><tr><th scope="col">Method</th><th scope="col">Precision</th><th scope="col">Recall</th><th scope="col">F1</th></tr></thead>
          <tbody>{modes.map(item => {
            const row = report.modes[item.id];
            return <tr key={item.id} className={mode === item.id ? 'selected' : ''}><th scope="row"><button type="button" onClick={() => setMode(item.id)} aria-pressed={mode === item.id}>{item.name}</button></th><td>{pct(row.precision)}</td><td>{pct(row.recall)}</td><td>{pct(row.f1)}</td></tr>;
          })}</tbody>
        </table></div>
        <p className="research-note">{report.modes[mode].tp} true positives · {report.modes[mode].fp} false positives · {report.modes[mode].fn} false negatives · {report.modes[mode].unsafeCases}/{(report.modes[mode].slices.unsupported ?? report.modes[mode].slices['hard-negative'])?.count ?? 0} denied, attributed or uncertain notes with emissions</p>
        <details className="history-group">
          <summary>Performance by scenario</summary>
          <div className="month-summary"><table>
            <thead><tr><th scope="col">Scenario</th><th scope="col">Cases</th><th scope="col">Exact match</th><th scope="col">False positives</th></tr></thead>
            <tbody>{Object.entries(report.modes[mode].slices).map(([key, row]) => <tr key={key}><th scope="row">{key}</th><td>{row.count}</td><td>{pct(row.exactMatch)}</td><td>{row.fp}</td></tr>)}</tbody>
          </table></div>
        </details>
        <label className="mode-control">Test cases <select value={slice} onChange={event => setSlice(event.target.value)}>
          <option value="all">All scenarios</option>
          {Object.keys(report.modes[mode].slices).map(value => <option value={value} key={value}>{value}</option>)}
        </select></label>
        <label className="check-option"><input type="checkbox" checked={errorsOnly} onChange={event => setErrorsOnly(event.target.checked)} /> Show mismatches only</label>
        <div className="evaluation-cases">
          {report.modes[mode].rows.filter(row => (slice === 'all' || row.slice === slice) && (!errorsOnly || !row.exact)).map(row => <details className="history-group" key={row.id}>
            <summary><q>{row.note}</q><span>{row.slice}</span></summary>
            <div className="case-detail">
              <p><strong>Expected</strong> {row.expected.map(category).join(', ') || 'Empty'}</p>
              <p><strong>Emitted</strong> {row.predicted.map(category).join(', ') || 'Empty'}</p>
              <button className="button quiet" type="button" onClick={() => onTry(row.note)}>Try in intake</button>
            </div>
          </details>)}
        </div>
      </> : <p className="status" role="status">Running the held-out evaluation…</p>}
    </section>
  </div>;
}
