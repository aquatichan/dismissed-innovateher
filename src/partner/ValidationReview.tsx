import { ClipboardCheck, Download } from 'lucide-react';
import { useState } from 'react';
import { downloadFile } from '../data';
import { protocol, reviewCases, schedule, type ReviewFormat } from './reviewCases.mjs';

type Assessment = { useful: string; faithful: string; unsafe: string };
type Review = Assessment & { caseId: string; format: ReviewFormat; seconds: number };
const empty = { useful: '', faithful: '', unsafe: '' };
const questions = [
  ['useful', 'Could you use this for initial history-taking without having to reconstruct the timeline?'],
  ['faithful', 'Compared with the source history, does this preserve the key symptom, timing, and impact?'],
  ['unsafe', 'Does this introduce an unsupported claim or omit a detail that could change how the case is handled?'],
] as const;

export function ValidationReview() {
  const [code, setCode] = useState('');
  const [consent, setConsent] = useState(false);
  const [runType, setRunType] = useState<'practice' | 'study'>('practice');
  const [reviewer, setReviewer] = useState('');
  const [started, setStarted] = useState<number | null>(null);
  const [assessment, setAssessment] = useState<Assessment>(empty);
  const [reviews, setReviews] = useState<Review[]>([]);
  const current = reviewer ? schedule(reviewer)[reviews.length] : undefined;
  const complete = Boolean(reviewer) && !current;

  return <div className="editing-column">
    <section className="card partner-card">
      <div className="card-heading"><span className="section-icon"><ClipboardCheck size={21} /></span><div>
        <h2>Clinician vignette review</h2><p>Protocol {protocol} · {reviewCases.length} fictional cases · two formats per case</p>
      </div></div>
      <p className="research-note">Use a reviewer code assigned by the study coordinator. This exercise captures clarity, fidelity, safety concerns, and review time. Responses stay in this tab until you export them.</p>
      {!reviewer && <form className="detail-editor" onSubmit={event => {
        event.preventDefault();
        if (consent && /^[A-Za-z0-9][A-Za-z0-9-]{2,19}$/.test(code)) setReviewer(code.toUpperCase());
      }}>
        <label htmlFor="reviewer-code">Reviewer code</label>
        <input id="reviewer-code" value={code} maxLength={20} autoComplete="off" required pattern="[A-Za-z0-9][A-Za-z0-9\-]{2,19}" onChange={event => setCode(event.target.value)} />
        <label className="history-question">Review type<select value={runType} onChange={event => {
          setRunType(event.target.value === 'study' ? 'study' : 'practice'); setConsent(false);
        }}><option value="practice">Practice run</option><option value="study">Coordinator-assigned study run</option></select></label>
        <label className="check-option"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />
          {runType === 'study' ? 'I am using my assigned code under the coordinator’s instructions.' : 'I understand this is practice and all vignettes are fictional.'}</label>
        <button type="submit" className="button primary" disabled={!consent}>Begin review</button>
      </form>}
      {complete && <>
        <p className="status">All {reviews.length} presentations are complete. Export your ratings for the coordinator.</p>
        <button type="button" className="button primary" onClick={() => downloadFile(new Blob([JSON.stringify({
          protocol, fictionalVignettes: true, reviewer, runType, assessments: reviews,
        }, null, 2)], { type: 'application/json' }), 'dismissed-review-' + reviewer + '.json')}><Download size={16} /> Export completed review</button>
      </>}
      {reviewer && <button type="button" className="button quiet" onClick={() => {
        if (!window.confirm('Clear all ratings in this tab?')) return;
        setReviewer(''); setCode(''); setConsent(false); setRunType('practice'); setStarted(null); setReviews([]); setAssessment(empty);
      }}>Clear review</button>}
    </section>
    {current && <section className="card partner-card">
      <div className="card-heading"><div><h2>Presentation {reviews.length + 1} of {reviewCases.length * 2}</h2><p>Fictional case {current.fixture.id} · {current.fixture.age}</p></div></div>
      {started === null ? <div className="action-row"><button className="button primary" type="button" onClick={() => setStarted(performance.now())}>Open and start timing</button></div> : <>
        <article className="callout">
          {current.format === 'structured' ? <ul className="plain-list">{current.fixture.brief.map(line => <li key={line}>{line}</li>)}</ul> : <p>{current.fixture.narrative}</p>}
        </article>
        {current.format === 'structured' && <details className="history-group"><summary>Show source history when assessing fidelity</summary><p>{current.fixture.narrative}</p></details>}
        <form onSubmit={event => {
          event.preventDefault();
          if (Object.values(assessment).some(value => !value)) return;
          setReviews([...reviews, { ...assessment, caseId: current.fixture.id, format: current.format, seconds: Math.round((performance.now() - started) / 100) / 10 }]);
          setAssessment(empty); setStarted(null);
        }}>
          {questions.map(([key, prompt]) => <label className="history-question" key={key}>{prompt}
            <select required value={assessment[key]} onChange={event => setAssessment({ ...assessment, [key]: event.target.value })}>
              <option value="">Choose a rating</option><option value="yes">Yes</option><option value="no">No</option><option value="unclear">Unclear</option>
            </select></label>)}
          <button type="submit" className="button primary">Save rating and continue</button>
        </form>
      </>}
    </section>}
  </div>;
}
