import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { shortDate, saveEntry, type DiaryEntry, type YesNo } from './model';
import { Chips } from './Chips';
import { TeddyBear } from './Garden';

type Props = { entries: DiaryEntry[]; onChange: (entries: DiaryEntry[]) => void; onLoadExample: () => void };
const emptyEntry: DiaryEntry = { date: '', pain: null, cycleDay: null, bleeding: '', bowel: '', bladder: '', sex: '', impact: '' };
const yesNo = ['Yes', 'No'] as const;
const bleedingLevels = ['None', 'Light', 'Moderate', 'Heavy'] as const;
const painLevels = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] as const;

export function Diary({ entries, onChange, onLoadExample }: Props) {
  const [draft, setDraft] = useState(emptyEntry);
  const [originalDate, setOriginalDate] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const dateRef = useRef<HTMLInputElement>(null);

  function update<K extends keyof DiaryEntry>(key: K, value: DiaryEntry[K]) {
    setDraft(current => ({ ...current, [key]: value }));
    setStatus('');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const hasObservation = [draft.pain, draft.cycleDay].some(value => value !== null) || draft.bleeding || draft.bowel || draft.bladder || draft.sex || draft.impact.trim() || draft.notes?.trim();
    if (!hasObservation) {
      setStatus('Add at least one observation before saving.');
      return;
    }
    if (draft.date !== originalDate && entries.some(entry => entry.date === draft.date)) {
      setStatus('This date already has an entry. Edit that entry to update it.');
      dateRef.current?.focus();
      return;
    }
    onChange(saveEntry(entries, { ...draft, impact: draft.impact.trim(), notes: draft.notes?.trim() || undefined }, originalDate));
    setDraft(emptyEntry);
    setOriginalDate(null);
    setStatus('Entry saved.');
  }

  function edit(entry: DiaryEntry) {
    setDraft(entry);
    setOriginalDate(entry.date);
    setStatus('');
    dateRef.current?.focus();
  }

  function remove(date: string) {
    onChange(entries.filter(entry => entry.date !== date));
    if (date === originalDate) {
      setDraft(emptyEntry);
      setOriginalDate(null);
    }
    setStatus('Entry removed.');
    dateRef.current?.focus();
  }

  return <>
    <section className="card">
      <div className="card-heading">
        
        <div><h2>{originalDate ? 'Edit a diary entry' : 'Add a diary entry'}</h2><p>One entry per day. Leave any field you’re unsure about blank.</p></div>
      </div>
      <form onSubmit={submit} className="diary-form">
        <div className="form-grid">
          <label>Date <input ref={dateRef} type="date" min="0001-01-01" max="9999-12-31" required value={draft.date} onChange={event => update('date', event.target.value)} /></label>
          <label>Cycle day <input type="number" min="1" max={Number.MAX_SAFE_INTEGER} step="1" value={draft.cycleDay ?? ''} onChange={event => update('cycleDay', event.target.value ? event.target.valueAsNumber : null)} placeholder="Optional" /></label>
          <label>Daily impact <input value={draft.impact} maxLength={80} onChange={event => update('impact', event.target.value)} placeholder="e.g. Left practice early" /></label>
        </div>
        <div className="chip-fields">
          <Chips legend="Worst pain that day (0 none, 10 worst you can imagine)" name="pain" value={draft.pain === null ? '' : String(draft.pain) as typeof painLevels[number]} options={painLevels} onChange={value => update('pain', value === '' ? null : Number(value))} />
          <Chips legend="Bleeding" name="bleeding" value={draft.bleeding} options={bleedingLevels} onChange={value => update('bleeding', value)} />
          <Chips legend="Pain when pooing" name="bowel" value={draft.bowel} options={yesNo} onChange={value => update('bowel', value as YesNo)} />
          <Chips legend="Pain when peeing" name="bladder" value={draft.bladder ?? ''} options={yesNo} onChange={value => update('bladder', value as YesNo)} />
          <Chips legend="Pain during or after sex" name="sex" value={draft.sex ?? ''} options={yesNo} onChange={value => update('sex', value as YesNo)} />
        </div>
        <p className="research-note">Tap a choice again to clear it. Skip anything that doesn’t apply, including the sex question.</p>
        <label className="diary-notes">Optional notes<textarea value={draft.notes ?? ''} maxLength={140} rows={2} onChange={event => update('notes', event.target.value)} placeholder="Anything else you want to remember?" /></label>
        <div className="action-row">
          <button className="button primary" type="submit"><Plus size={16} aria-hidden="true" /> {originalDate ? 'Save changes' : 'Add entry'}</button>
          {originalDate && <button className="button quiet" type="button" onClick={() => { setDraft(emptyEntry); setOriginalDate(null); setStatus(''); }}>Cancel</button>}
        </div>
        <p className="status" role="status">{status}</p>
      </form>
    </section>
    <section className="card">
      <div className="card-heading">
        <div><h2>Diary timeline</h2><p>{entries.length ? entries.length + (entries.length === 1 ? ' day logged' : ' days logged') : 'Add a dated entry to start your timeline.'}</p></div>
        {!entries.length && <button className="button quiet" type="button" onClick={() => { onLoadExample(); setStatus('Example entries added.'); }}>Load example entries</button>}
      </div>
      {!entries.length && <div className="empty-bear"><TeddyBear size={64} /><p>Your first entry will appear here</p></div>}
      {entries.length > 0 && <>
        <p className="timeline-note">Only logged dates are shown. Days between entries may have no observations.</p>
        <ul className="timeline">
          {entries.map(entry => <li key={entry.date}>
            <div className="timeline-main">
              <strong>{shortDate(entry.date)}</strong>
              <p>{[
                entry.cycleDay !== null && 'Cycle day ' + entry.cycleDay,
                entry.pain !== null && 'Pain ' + entry.pain + '/10',
                entry.bleeding && 'Bleeding: ' + entry.bleeding.toLowerCase(),
                entry.bowel && 'Pain when pooing: ' + entry.bowel.toLowerCase(),
                entry.bladder && 'Pain when peeing: ' + entry.bladder.toLowerCase(),
                entry.sex && 'Pain with sex: ' + entry.sex.toLowerCase(),
                entry.impact,
                entry.notes,
              ].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="timeline-actions">
              <button type="button" className="icon-button" aria-label={'Edit ' + shortDate(entry.date)} onClick={() => edit(entry)}><Pencil size={15} /></button>
              <button type="button" className="icon-button" aria-label={'Remove ' + shortDate(entry.date)} onClick={() => remove(entry.date)}><Trash2 size={16} /></button>
            </div>
          </li>)}
        </ul>
      </>}
    </section>
  </>;
}
