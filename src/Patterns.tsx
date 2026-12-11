import { AlertTriangle, CircleCheck, CircleDashed, CircleHelp, CircleMinus, ExternalLink, ListChecks, Scale } from 'lucide-react';
import type { HistoryAnswers } from './History';
import type { Detail, DiaryEntry } from './model';
import { PainChart } from './PainChart';
import { chartPoints, findPatterns, limitsStatement, pmosChecklist, sources, type CriterionState, type Source } from './patternRules';

const stateLabels: Record<CriterionState, { label: string; Icon: typeof CircleCheck }> = {
  reported: { label: 'You reported this', Icon: CircleCheck },
  'not-reported': { label: 'Not in your entries', Icon: CircleDashed },
  'needs-clinician': { label: 'Needs a clinician or test', Icon: CircleHelp },
  'not-used': { label: 'Not used at your stage', Icon: CircleMinus },
};

function Cite({ source }: { source: Source }) {
  return <a className="research-source" href={source.url} target="_blank" rel="noopener noreferrer">{source.label} <ExternalLink size={12} aria-hidden="true" /></a>;
}

type Props = { details: Detail[]; answers: HistoryAnswers; diary: DiaryEntry[]; onNavigate: (screen: 'note' | 'history' | 'diary') => void };

export function Patterns({ details, answers, diary, onNavigate }: Props) {
  const input = { details, answers, diary };
  const patterns = findPatterns(input);
  const pmos = pmosChecklist(input);
  const points = chartPoints(diary);
  const stageText = pmos.stage === 'unknown' ? 'Add how many years ago your first period was in Guided history to apply the right criteria.'
    : pmos.stage === 'adolescent' ? `About ${pmos.years} years since a first period, so the adolescent criteria apply (within 8 years).`
    : `About ${pmos.years} years since a first period, so the adult criteria apply.`;

  return <div className="editing-column">
    <section className="card limits-panel" aria-labelledby="limits-title">
      <div className="card-heading"><span className="section-icon"><Scale size={20} aria-hidden="true" /></span>
        <div><h2 id="limits-title">What this page can and can’t tell you</h2><p>{limitsStatement}</p></div>
      </div>
      <div className="research-links"><Cite source={sources.nnoaham} /><Cite source={sources.nice} /></div>
    </section>

    <section className="card" aria-labelledby="patterns-title">
      <div className="card-heading"><span className="section-icon"><ListChecks size={20} aria-hidden="true" /></span>
        <div><h2 id="patterns-title">Patterns to discuss</h2><p>{patterns.length ? patterns.length + ' patterns matched from your confirmed details, guided history and diary.' : 'No patterns yet. Confirm details from a note, answer guided history prompts or log diary days.'}</p></div>
      </div>
      {!patterns.length && <div className="action-row">
        <button type="button" className="button quiet" onClick={() => onNavigate('note')}>Add a symptom note</button>
        <button type="button" className="button quiet" onClick={() => onNavigate('diary')}>Log a diary day</button>
      </div>}
      <ul className="pattern-list">
        {patterns.map(pattern => <li key={pattern.id} className="pattern">
          <h3>{pattern.title}</h3>
          <ul className="pattern-evidence">{pattern.evidence.map(line => <li key={line}>{line}</li>)}</ul>
          <details>
            <summary>Why a clinician may ask about this</summary>
            <p>{pattern.why}</p>
            <div className="research-links">{pattern.sources.map(source => <Cite key={source.url} source={source} />)}</div>
          </details>
          <p className="pattern-ask"><strong>Question to bring</strong> {pattern.ask}</p>
        </li>)}
      </ul>
    </section>

    {points.length > 1 && <section className="card" aria-labelledby="chart-title">
      <div className="card-heading"><div><h2 id="chart-title">When pain happens in your cycle</h2><p>Only days with both a pain rating and a cycle day are shown. This chart also appears on your visit brief.</p></div></div>
      <PainChart points={points} />
    </section>}

    <section className="card" aria-labelledby="pmos-title">
      <div className="card-heading"><div>
        <h2 id="pmos-title">PMOS (formerly PCOS) checklist</h2>
        <p>What clinicians look at, and what your entries can and can’t show. {stageText}</p>
      </div></div>
      <dl className="criteria-list">
        {pmos.criteria.map(criterion => {
          const { label, Icon } = stateLabels[criterion.state];
          return <div key={criterion.id} className={'criterion state-' + criterion.state}>
            <dt><Icon size={18} aria-hidden="true" /> {criterion.label} <span className="criterion-state">{label}</span></dt>
            <dd>
              {criterion.evidence.length > 0 && <ul>{criterion.evidence.map(line => <li key={line}>{line}</li>)}</ul>}
              <p>{criterion.note}</p>
            </dd>
          </div>;
        })}
      </dl>
      <p className="pattern-ask"><strong>Summary</strong> {pmos.summary}</p>
      {pmos.stage === 'unknown' && <button type="button" className="button quiet" onClick={() => onNavigate('history')}>Answer “years since first period”</button>}
      <div className="research-links"><Cite source={sources.pmos} /><Cite source={sources.pmosAdult} /><Cite source={sources.rename} /></div>
    </section>

    <section className="card research-urgent" aria-labelledby="urgent-title">
      <h2 id="urgent-title"><AlertTriangle size={18} aria-hidden="true" /> Don’t wait for an appointment if…</h2>
      <p>Pelvic pain is severe or getting worse, or comes with fainting or very heavy bleeding. Get urgent care, and ask a trusted adult to help if you can.</p>
      <Cite source={sources.nhs} />
    </section>
  </div>;
}
