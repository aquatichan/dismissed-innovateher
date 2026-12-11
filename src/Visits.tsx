import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Chips, ChipsMulti } from './Chips';
import { dismissals } from './dismissals';
import { sources } from './patternRules';
import { emptyVisit, heardLabel, summarizeVisits, visitNextLimit, visitOutcomes, visitSaidLimit, visitTried, visitWho, type Visit } from './visitLog';
import { shortDate } from './model';
import { TeddyBear } from './Garden';

type Props = { visits: Visit[]; questions: string[]; onChange: (visits: Visit[]) => void; onAsk: (question: string) => void; onNavigate: (screen: 'dismissals') => void };
export const referralQuestion = 'What I have tried has not helped enough. Can we talk about referral to a specialist?';
const heardIds = dismissals.map(item => item.id);
const heardLabels = Object.fromEntries(dismissals.map(item => [item.id, heardLabel(item.id)]));

export function Visits({ visits, questions, onChange, onAsk, onNavigate }: Props) {
  const [draft, setDraft] = useState<Visit>(emptyVisit);
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const dateRef = useRef<HTMLInputElement>(null);
  const summary = summarizeVisits(visits);
  const asked = questions.some(question => question.trim() === referralQuestion);
  const full = questions.every(question => question.trim());

  function update<K extends keyof Visit>(key: K, value: Visit[K]) {
    setDraft(current => ({ ...current, [key]: value }));
    setStatus('');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.who && !draft.heard.length && !draft.said.trim() && !draft.tried.length && !draft.outcome) {
      setStatus('Add at least who you saw or what happened.');
      return;
    }
    const rest = visits.filter(visit => visit.date !== editing);
    if (rest.some(visit => visit.date === draft.date)) {
      setStatus('There is already a visit on this date. Edit that one instead.');
      dateRef.current?.focus();
      return;
    }
    onChange([...rest, { ...draft, said: draft.said.trim(), next: draft.next.trim() }].sort((a, b) => a.date.localeCompare(b.date)));
    setDraft(emptyVisit);
    setEditing(null);
    setStatus('Visit saved.');
  }

  return <>
    {summary.count === 0 && <section className="card empty-state">
      <TeddyBear size={72} />
      <div><h2>No visits logged yet</h2><p>After your next appointment, add what you were told and what was tried. Over time it shows what has and hasn’t helped.</p></div>
    </section>}
    {summary.count > 0 && <section className="card visit-summary" aria-labelledby="visit-summary-title">
      <h2 id="visit-summary-title" className="visually-hidden">Your visits so far</h2>
      <div className="visit-stats">
        <div><strong>{summary.count}</strong><span>{summary.count === 1 ? 'visit logged' : 'visits logged'}</span></div>
        <div><strong>{summary.toldNormal}</strong><span>{summary.toldNormal === 1 ? 'visit with a common brush-off' : 'visits with a common brush-off'}</span></div>
        <div><strong>{summary.notWorking.length}</strong><span>{summary.notWorking.length === 1 ? 'treatment that didn’t help' : 'treatments that didn’t help'}</span></div>
      </div>
      {summary.suggestReferralQuestion && <div className="visit-callout">
        <p><strong>You’ve tried {summary.notWorking.join(' and ').toLowerCase()} without enough improvement.</strong> NICE guidance says to consider referral when initial treatment is not effective, not tolerated or not suitable. That is a fair thing to raise.</p>
        <div className="dismissal-foot">
          <a className="research-source" href={sources.nice.url} target="_blank" rel="noopener noreferrer">{sources.nice.label} <ExternalLink size={12} aria-hidden="true" /></a>
          <button type="button" className="button quiet" disabled={asked || full} onClick={() => onAsk(referralQuestion)}><Plus size={15} aria-hidden="true" /> {asked ? 'On your brief' : full ? 'Brief questions full' : 'Ask about referral'}</button>
        </div>
      </div>}
    </section>}

    <section className="card">
      <div className="card-heading"><div>
        <h2>{editing ? 'Edit a visit' : 'Log a visit'}</h2>
        <p>Right after an appointment is the easiest time. Your next appointment can then start where this one ended.</p>
      </div></div>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>Date <input ref={dateRef} type="date" required min="1900-01-01" max="9999-12-31" value={draft.date} onChange={event => update('date', event.target.value)} /></label>
        </div>
        <div className="chip-fields">
          <Chips legend="Who did you see?" name="visit-who" value={draft.who} options={visitWho} onChange={value => update('who', value)} />
          <ChipsMulti legend="Did you hear any of these?" values={draft.heard} options={heardIds} labels={heardLabels} onChange={value => update('heard', value)} />
        </div>
        <label className="diary-notes">What they said, in your words<textarea rows={2} maxLength={visitSaidLimit} value={draft.said} onChange={event => update('said', event.target.value)} placeholder="For example, said it’s normal and to come back if it gets worse" /></label>
        <div className="chip-fields">
          <ChipsMulti legend="What was tried or ordered?" values={draft.tried} options={visitTried} onChange={value => update('tried', value)} />
          <Chips legend="Did it help?" name="visit-outcome" value={draft.outcome} options={visitOutcomes} onChange={value => update('outcome', value)} />
        </div>
        <label className="diary-notes">Plan or next step<input maxLength={visitNextLimit} value={draft.next} onChange={event => update('next', event.target.value)} placeholder="For example, review in 3 months" /></label>
        <div className="action-row">
          <button className="button primary" type="submit"><Plus size={16} aria-hidden="true" /> {editing ? 'Save changes' : 'Add visit'}</button>
          {editing && <button className="button quiet" type="button" onClick={() => { setDraft(emptyVisit); setEditing(null); setStatus(''); }}>Cancel</button>}
          <button className="button quiet" type="button" onClick={() => onNavigate('dismissals')}>What to say next time</button>
        </div>
        <p className="status" role="status">{status}</p>
      </form>
    </section>

    {summary.count > 0 && <section className="card">
      <div className="card-heading"><div><h2>Your visits</h2><p>The latest three appear on your brief.</p></div></div>
      <ol className="visit-timeline">
        {[...summary.sorted].reverse().map(visit => <li key={visit.date}>
          <div className="visit-main">
            <strong>{shortDate(visit.date)}{visit.who && ' · ' + visit.who}</strong>
            {visit.said && <p className="visit-said">{visit.said}</p>}
            <div className="visit-tags">
              {visit.heard.map(id => <span key={id} className="visit-tag heard">{heardLabels[id]}</span>)}
              {visit.tried.map(item => <span key={item} className="visit-tag">{item}</span>)}
              {visit.outcome && <span className={'visit-tag outcome' + (visit.outcome === 'No change' || visit.outcome === 'Worse' ? ' bad' : '')}>{visit.outcome}</span>}
            </div>
            {visit.next && <p className="visit-next">Next: {visit.next}</p>}
          </div>
          <div className="timeline-actions">
            <button type="button" className="icon-button" aria-label={'Edit visit on ' + shortDate(visit.date)} onClick={() => { setDraft(visit); setEditing(visit.date); setStatus(''); dateRef.current?.focus(); }}><Pencil size={15} /></button>
            <button type="button" className="icon-button" aria-label={'Remove visit on ' + shortDate(visit.date)} onClick={() => { onChange(visits.filter(item => item.date !== visit.date)); if (editing === visit.date) { setDraft(emptyVisit); setEditing(null); } setStatus('Visit removed.'); }}><Trash2 size={16} /></button>
          </div>
        </li>)}
      </ol>
    </section>}
  </>;
}
