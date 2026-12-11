import { Download, FileText } from 'lucide-react';
import { useRef, useState } from 'react';
import { downloadFile } from '../data';
import { readInstrument, retainVisible, visibleItems, type Answer, type Answers, type Instrument, type Item } from './instrument';

const sources = [
  { name: 'Women’s Health Symptom Survey (WHSS)', url: 'https://www.ephect.org/couch/uploads/file/werf-whss-questionnaire-english.pdf', label: 'Open original WERF questionnaire', authority: 'World Endometriosis Research Foundation' },
  { name: 'Endometriosis Health Profile (EHP-30)', url: 'https://innovation.ox.ac.uk/licence-details/endometriosis-health-profile-ehp', label: 'Official instrument and licensing', authority: 'Oxford University Innovation' },
];

function Response({ item, value, onChange }: { item: Item; value?: Answer; onChange: (answer: Answer) => void }) {
  if (item.kind === 'single' || item.kind === 'multiple') {
    return <fieldset className="instrument-field">
      <legend>{item.prompt}</legend>{item.instruction && <p>{item.instruction}</p>}
      {item.choices?.map(choice => <label className="check-option" key={choice.id}>
        <input name={'question-' + item.id} type={item.kind === 'single' ? 'radio' : 'checkbox'}
          checked={Array.isArray(value) ? value.includes(choice.id) : value === choice.id} onChange={event => {
            if (item.kind === 'single') onChange(choice.id);
            else {
              const selected = Array.isArray(value) ? value : [];
              onChange(event.target.checked ? [...selected, choice.id] : selected.filter(option => option !== choice.id));
            }
          }} />{choice.label}
      </label>)}
      {Boolean(value?.length) && <button type="button" className="button quiet" onClick={() => onChange('')}>Clear response</button>}
    </fieldset>;
  }
  return <div className="instrument-field">
    <label htmlFor={'question-' + item.id}>{item.prompt}</label>
    {item.instruction && <p id={'instruction-' + item.id}>{item.instruction}</p>}
    <input id={'question-' + item.id} aria-describedby={item.instruction ? 'instruction-' + item.id : undefined}
      type={item.kind} step={item.kind === 'number' ? 'any' : undefined} min={item.min} max={item.max} maxLength={1000}
      value={typeof value === 'string' ? value : ''} onChange={event => onChange(event.target.value)} />
  </div>;
}

export function Instruments() {
  const [instrument, setInstrument] = useState<Instrument>();
  const [answers, setAnswers] = useState<Answers>({});
  const [authorized, setAuthorized] = useState(false);
  const [status, setStatus] = useState('');
  const [sourceHash, setSourceHash] = useState('');
  const generation = useRef(0);
  const visible = instrument ? visibleItems(instrument, answers) : new Set<string>();

  return <div className="editing-column">
    <section className="card partner-card">
      <div className="card-heading"><span className="section-icon"><FileText size={20} /></span><div><h2>Official questionnaire sources</h2><p>Open the instrument publisher’s copy or load an authorized electronic version from this device.</p></div></div>
      <ul className="timeline">
        {sources.map(source => <li key={source.name}><div><strong>{source.name}</strong><p className="research-note">{source.authority}</p></div>
          <a className="button quiet" href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a>
        </li>)}
      </ul>
      <div className="detail-editor">
        <label className="check-option"><input type="checkbox" checked={authorized} onChange={event => { setAuthorized(event.target.checked); if (!event.target.checked) { generation.current++; setInstrument(undefined); setAnswers({}); setSourceHash(''); setStatus(''); } }} />
          I have permission to use this electronic version and will enter fictional responses here.</label>
        <label htmlFor="instrument-file">Load an authorized instrument package</label>
        <input id="instrument-file" type="file" accept=".json,application/json" disabled={!authorized || Boolean(instrument)} onChange={async event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          const request = ++generation.current;
          setStatus('');
          try {
            if (file.size > 500_000) throw new Error('The instrument package must be smaller than 500 KB.');
            const data = await file.arrayBuffer();
            const parsed = readInstrument(JSON.parse(new TextDecoder().decode(data)));
            const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
            if (request !== generation.current) return;
            setSourceHash(Array.from(digest, value => value.toString(16).padStart(2, '0')).join(''));
            setInstrument(parsed); setAnswers({});
            setStatus('Package opened on this device.');
          } catch (error) { if (request === generation.current) setStatus(error instanceof Error ? error.message : 'Could not read the instrument.'); }
        }} />
        <p className="research-note">The package preserves wording, option order, and supported skip rules. Check the electronic layout against the approved copy before use.</p>
        <p className="status" role="status">{status}</p>
      </div>
    </section>
    {instrument && <section className="card partner-card">
      <div className="card-heading"><div><h2>{instrument.title}</h2><p>Version {instrument.version} · {instrument.language} · {Object.keys(answers).length} of {visible.size} visible items answered</p></div></div>
      {instrument.introduction && <p className="instrument-content">{instrument.introduction}</p>}
      <p className="research-note">Imported package rights reference: {instrument.rightsReference}. <a href={instrument.sourceUrl} target="_blank" rel="noopener noreferrer">Publisher source</a></p>
      <form onSubmit={event => {
        event.preventDefault();
        downloadFile(new Blob([JSON.stringify({
          schema: 'dismissed-instrument-response-1', fictional: true, instrument: instrument.instrument, version: instrument.version,
          language: instrument.language, packageSHA256: sourceHash, answers: retainVisible(instrument, answers),
        }, null, 2)], { type: 'application/json' }), 'dismissed-instrument-responses.json');
      }}>
        {instrument.sections.map((section, index) => <section className="instrument-section" key={index}>
          <h3>{section.title}</h3>
          {section.items.filter(item => visible.has(item.id)).map(item => <Response item={item} key={item.id} value={answers[item.id]}
            onChange={value => setAnswers(current => retainVisible(instrument, { ...current, [item.id]: value }))} />)}
        </section>)}
        <div className="action-row">
          <button className="button primary" type="submit"><Download size={16} /> Export fictional responses</button>
          <button className="button quiet" type="button" onClick={() => {
            setInstrument(undefined); setAnswers({}); setStatus('Instrument and responses cleared.');
          }}>Close and clear form</button>
        </div>
      </form>
    </section>}
  </div>;
}
