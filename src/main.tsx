import { StrictMode, useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { AlertTriangle, LogOut, Stethoscope, ArrowRight, AudioLines, ListChecks, BookOpen, CalendarDays, ChartNoAxesCombined, Check, ClipboardCheck, Cloud, Database, FileText, FlaskConical, Heart, LockKeyhole, MessageSquareQuote, PenLine, Plus, RotateCcw, ScanText, X } from 'lucide-react';
import { Brief, initialBriefOptions } from './Brief';
import { Diary } from './Diary';
import { History, answeredCount, historyItems } from './History';
import { Trends } from './Trends';
import { Prep } from './Prep';
import { Research } from './Research';
import { Patterns } from './Patterns';
import { LocalVoice } from './LocalVoice';
import { ImageImport } from './ImageImport';
import { Translation } from './Translation';
import { WhenTheySay } from './WhenTheySay';
import { Visits } from './Visits.tsx';
import { SupportLetter } from './SupportLetter';
import { ModelLab } from './ModelLab';
import { SyncPanel } from './partner/SyncPanel';
import { ClinicianPortal } from './partner/ClinicianPortal';
import { Instruments } from './partner/Instruments';
import { ValidationReview } from './partner/ValidationReview';
import { parseKeys } from './partner/crypto';
import { blankDraft, buildQuestions, downloadFile, exampleDraft, readDraft, readSavePreference, writeDraft, writeSavePreference, type Draft } from './data';
import { requestExtraction } from './extraction/client';
import type { ExtractionMode, ExtractionResult, ExtractionSuggestion } from './extraction/index';
import { detailLimit, exampleDiary, noteLimit, questionLimit, symptomKinds, type Detail, type SymptomKind } from './model';
import logoMark from './logo-mark.png';
import './styles.css';
import './workspace.css';
import './partner/partner.css';

const screens = [
  { id: 'note', label: 'Symptom note', description: 'Turn your words into details you can check and edit', Icon: PenLine },
  { id: 'dismissals', label: 'When they say…', description: 'What to say when you’re told it’s normal, with what the guidance actually says', Icon: MessageSquareQuote },
  { id: 'visits', label: 'Visits', description: 'What you were told and what was tried, so each appointment starts where the last one ended', Icon: Stethoscope },
  { id: 'history', label: 'Guided history', description: 'Fill in any details you want to talk through at your visit', Icon: BookOpen },
  { id: 'diary', label: 'Diary', description: 'Log a date and what you noticed', Icon: CalendarDays },
  { id: 'trends', label: 'Trends', description: 'See the patterns in the days you logged', Icon: ChartNoAxesCombined },
  { id: 'patterns', label: 'Patterns', description: 'What your entries match in published guidelines, with the limits printed alongside', Icon: ListChecks },
  { id: 'brief', label: 'Visit brief', description: 'Choose what to bring to your appointment', Icon: FileText },
  { id: 'lab', label: 'Model lab', description: 'Inspect the extractor, rerun the benchmark and try its mistakes', Icon: FlaskConical },
  { id: 'evidence', label: 'Evidence', description: 'Read the guidelines, published findings and offline research', Icon: ScanText },
  { id: 'data', label: 'Your data', description: 'Everything stays on this device. Choose what is saved, export it or delete it', Icon: Database },
  { id: 'sync', label: 'Secure sync', description: 'Move your encrypted draft between devices and share a read-only visit brief', Icon: Cloud },
  { id: 'instruments', label: 'Questionnaires', description: 'Find official sources and open authorized electronic forms locally', Icon: ClipboardCheck },
  { id: 'review', label: 'Clinical review', description: 'Compare fictional visit materials using the clinician review protocol', Icon: FileText },
] as const;

// Relay-backed and research-only screens need the Node server or licensed material, so the
// judged build hides them. Set VITE_PARTNER_FEATURES=true to show them.
const partnerScreens = ['sync', 'instruments', 'review'];
const showPartner = import.meta.env.VITE_PARTNER_FEATURES === 'true';
const visibleScreens = screens.filter(item => showPartner || !partnerScreens.includes(item.id));

type Screen = typeof screens[number]['id'];
type DetailEditor = Detail & { source?: string; manual?: boolean };

function today() {
  const date = new Date();
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part, index) => String(part).padStart(index ? 2 : 4, '0')).join('-');
}

// Leaves for a neutral page and replaces this history entry, for when someone walks in.
function quickExit() {
  window.location.replace('https://www.bbc.co.uk/weather');
}

function App() {
  const [screen, setScreen] = useState<Screen>('note');
  const [visited, setVisited] = useState<Screen[]>([]);
  const [draftEpoch, setDraftEpoch] = useState(0);
  const [savedDraft] = useState(readDraft);
  const [draft, setDraft] = useState<Draft>(savedDraft ?? blankDraft);
  const [example, setExample] = useState(false);
  const { note, concern, details, questions, diary, answers, prep, visits } = draft;
  const [remember, setRemember] = useState(readSavePreference);
  const [storageMessage, setStorageMessage] = useState('');
  const [simple, setSimple] = useState(false);
  const [reminder, setReminder] = useState(false);
  const [suggestions, setSuggestions] = useState<ExtractionSuggestion[]>([]);
  const [analysis, setAnalysis] = useState<ExtractionResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [mode, setMode] = useState<ExtractionMode>('hybrid');
  const [options, setOptions] = useState(initialBriefOptions);
  const [editor, setEditor] = useState<DetailEditor | null>(null);
  const [status, setStatus] = useState('');
  const [noteChanged, setNoteChanged] = useState(false);
  const workspace = useRef<HTMLDivElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const intent = useRef<'blank' | 'example'>('blank');
  const [resetIntent, setResetIntent] = useState<'blank' | 'example'>('blank');
  const generation = useRef(0);
  const activeScreen = screens.find(item => item.id === screen) ?? screens[0];
  const isEmpty = !note.trim() && !details.length && !diary.length && !visits.length && !Object.values(answers).some(value => value.trim());
  const showBrief = ['note', 'dismissals', 'visits', 'history', 'diary', 'trends', 'patterns', 'brief'].includes(screen);

  function setField<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  useEffect(() => {
    let last = 0;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      const now = Date.now();
      if (now - last < 600) quickExit();
      last = now;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (remember && !example && !writeDraft(draft)) setStorageMessage('This browser is blocking local storage. Your draft stays in this tab.');
  }, [draft, remember, example]);

  function navigate(next: Screen, scroll = true) {
    setScreen(next);
    setVisited(current => current.includes(next) ? current : [...current, next]);
    requestAnimationFrame(() => {
      workspace.current?.focus({ preventScroll: true });
      if (scroll && window.scrollY > 100) workspace.current?.scrollIntoView({ block: 'start' });
    });
  }

  function changeNote(value: string) {
    generation.current++;
    setField('note', value.slice(0, noteLimit));
    setSuggestions([]);
    setAnalysis(null);
    setProcessing(false);
    setNoteChanged(Boolean(value.trim()));
    if (editor?.source) setEditor(null);
    setStatus('');
  }

  async function reviewNote() {
    const request = ++generation.current;
    setProcessing(true);
    setSuggestions([]);
    if (editor?.source) setEditor(null);
    setStatus('Reading note…');
    try {
      const next = await requestExtraction(note, details, mode);
      if (request !== generation.current) return;
      setAnalysis(next);
      setSuggestions(next.suggestions);
      setNoteChanged(false);
      setStatus(next.suggestions.length ? next.suggestions.length + ' suggestions to review.' : 'No new suggestions found. You can add a detail by hand.');
      reviewHeading.current?.focus();
    } catch {
      if (request === generation.current) setStatus('The extractor could not run. Add details by hand below.');
    } finally {
      if (request === generation.current) setProcessing(false);
    }
  }

  function storeDetail(detail: Detail) {
    setDraft(current => ({ ...current, details: [...current.details.filter(item => item.kind !== detail.kind), { kind: detail.kind, value: detail.value }] }));
    setSuggestions(current => current.filter(item => item.kind !== detail.kind));
    setEditor(null);
    setStatus('Detail added to the visit brief.');
    reviewHeading.current?.focus();
  }

  function editDetail(event: FormEvent) {
    event.preventDefault();
    if (editor?.value.trim()) storeDetail({ kind: editor.kind, value: editor.value.trim() });
  }

  function dismissSuggestion(suggestion: ExtractionSuggestion) {
    setSuggestions(current => current.filter(item => item.kind !== suggestion.kind));
    if (editor?.kind === suggestion.kind) setEditor(null);
    setStatus('Suggestion dismissed.');
    reviewHeading.current?.focus();
  }

  function replaceDraft(next: Draft) {
    generation.current++;
    setDraftEpoch(current => current + 1);
    setDraft(next);
    setSuggestions([]);
    setAnalysis(null);
    setOptions(initialBriefOptions);
    setProcessing(false);
    setEditor(null);
    setStatus('');
    setNoteChanged(false);
  }

  // The example never overwrites what is saved; leaving it brings the saved draft back.
  function enterExample() {
    replaceDraft(exampleDraft);
    setExample(true);
    setScreen('note');
    resetDialog.current?.close();
  }

  function leaveExample() {
    replaceDraft((remember && readDraft()) || blankDraft);
    setExample(false);
    setScreen('note');
  }

  function resetDraft() {
    if (intent.current === 'example') { enterExample(); return; }
    generation.current++;
    setDraftEpoch(current => current + 1);
    setExample(false);
    setDraft(blankDraft);
    setSuggestions([]);
    setAnalysis(null);
    setOptions(initialBriefOptions);
    setProcessing(false);
    setEditor(null);
    setStatus('');
    setNoteChanged(false);
    setStorageMessage(writeDraft(null) ? '' : 'This browser blocked local deletion.');
    setScreen('note');
    resetDialog.current?.close();
    requestAnimationFrame(() => document.getElementById('note')?.focus());
  }

  function confirmReset(next: 'blank' | 'example') {
    intent.current = next;
    setResetIntent(next);
    // Nothing is lost when the draft is already saved, so the example opens straight away.
    if (next === 'example' && (example || remember || isEmpty)) { enterExample(); return; }
    resetDialog.current?.showModal();
  }

  function setQuestion(index: number, value: string) {
    setField('questions', questions.map((question, position) => position === index ? value : question));
  }

  const visibleDetails = symptomKinds.flatMap(({ id, label }) => {
    const detail = details.find(item => item.kind === id);
    const suggestion = suggestions.find(item => item.kind === id);
    return detail || suggestion ? [{ id, label, detail, suggestion }] : [];
  });

  return <>
    <a className="skip-link" href="#workspace">Skip to workspace</a>
    <header className="site-header">
      <div className="shell header-inner">
        <button className="brand" type="button" aria-label="Dismissed home" onClick={() => navigate('note', false)}>
          <img className="brand-mark" src={logoMark} alt="" width={36} height={36} />
          Dismissed<span className="brand-period" aria-hidden="true">.</span>
        </button>
        <span className="demo-label"><span aria-hidden="true" /> {example ? 'Example' : remember ? 'Saved on this device' : 'Not saved'}</span>
        {example ? <button className="button reset-button" type="button" onClick={leaveExample}>
          <RotateCcw size={15} aria-hidden="true" /> Leave example
        </button> : <button className="button reset-button" type="button" onClick={() => confirmReset('blank')}>
          <RotateCcw size={15} aria-hidden="true" /> Start fresh
        </button>}
        <button className="button quick-exit" type="button" title="Leave quickly (Esc twice)" onClick={quickExit}>
          <LogOut size={15} aria-hidden="true" /> Quick exit
        </button>
      </div>
    </header>

    <main className={'shell app-layout' + (simple ? ' plain-mode' : '')} id="top">
      <div className="sidebar">
        <nav className="section-nav" aria-label="Appointment workspace">
          {visibleScreens.map(({ id, label, Icon }) =>
            <button className={screen === id ? 'nav-button active' : 'nav-button'} key={id} type="button" aria-current={screen === id ? 'page' : undefined} onClick={() => navigate(id)}>
              <Icon size={18} aria-hidden="true" /> {label}
            </button>
          )}
        </nav>
        <p className="privacy-rail"><LockKeyhole size={15} /> {example ? 'Example, not saved' : remember ? 'Private, saved on this device' : 'Private, this tab only'}</p>
      </div>

      <div className="app-content" id="workspace" ref={workspace} tabIndex={-1}>
      <header className="workspace-title">
        <div><h1>{activeScreen.label}</h1><p>{activeScreen.description}</p></div>
        {screen === 'note' && <button className="button title-cta" type="button" onClick={() => navigate('lab')}><FlaskConical size={18} /> Model lab <ArrowRight size={16} /></button>}
      </header>
      {example && <div className="example-banner" role="status">
        <p><strong>You’re looking at an example.</strong> These are made-up notes from a 16-year-old. Nothing you change here is saved.</p>
        <button type="button" className="button primary" onClick={leaveExample}>Back to my own</button>
      </div>}
      {screen === 'note' && !simple && <section className="home-hero" aria-label="Your record so far">
        <div className="home-copy">
          <h2>Your words, in the language your doctor uses</h2>
          <p>Write what happened the way you’d say it. Dismissed shows how a clinician reads it, names the guideline that says so, and builds a one-page brief to bring.</p>
          {isEmpty && !example ? <div className="home-stats home-start">
            <button type="button" className="button primary" onClick={() => document.getElementById('note')?.focus()}>Write your first note</button>
            <button type="button" className="button quiet" onClick={() => confirmReset('example')}>See an example first</button>
          </div> : <div className="home-stats">
            <button type="button" onClick={() => navigate('diary')}><strong>{diary.length}</strong> days logged</button>
            <button type="button" onClick={() => navigate('history')}><strong>{answeredCount(answers)}/{historyItems.length}</strong> history prompts</button>
            <button type="button" onClick={() => navigate('brief')}><strong>{details.length}</strong> confirmed details</button>
          </div>}
          <button type="button" className="hero-link" onClick={() => navigate('dismissals')}>Been told it’s normal? See what to say <ArrowRight size={14} aria-hidden="true" /></button>
        </div>
        <Translation details={details} />
      </section>}
      {reminder && screen === 'diary' && !diary.some(entry => entry.date === today()) && <p className="daily-reminder">Diary reminder · If you noticed something today, add a dated entry.</p>}
      <div className={'workspace' + (showBrief ? '' : ' workspace-wide')}>
        <div className="editing-column">
          {screen === 'note' && <>
            <section className="card note-card">
              <div className="card-heading">
                
                <div><h2>In your own words</h2><p>What happened, when did it happen, and what did it interrupt?</p></div>
              </div>
              <div className="note-field">
                <label className="visually-hidden" htmlFor="note">Symptom note</label>
                <textarea id="note" maxLength={noteLimit} value={note} onChange={event => changeNote(event.target.value)}
                  placeholder="For example, my cramps got so bad I missed school." aria-describedby="note-count" />
                <span id="note-count" className="note-count">{note.length} / {noteLimit}</span>
              </div>
              <div className="action-row note-actions">
                <button type="button" className="button primary" disabled={!note.trim() || processing} onClick={() => void reviewNote()}><AudioLines size={17} /> {processing ? 'Reading note…' : 'Analyze note'}</button>
                <LocalVoice onTranscript={value => changeNote([document.querySelector<HTMLTextAreaElement>('#note')?.value, value].filter(Boolean).join(' '))} />
                <ImageImport key={draftEpoch} onText={changeNote} />
                <button type="button" className="button quiet" onClick={() => changeNote('')} disabled={!note}>Clear</button>
              </div>
              {!simple && <label className="mode-control">Extraction mode <select value={mode} onChange={event => { setMode(event.target.value as ExtractionMode); changeNote(note); }}>
                <option value="hybrid">Hybrid · model + rules</option><option value="model">Model only</option><option value="rules">Rules only</option>
              </select></label>}
            </section>

            <section className="card review-card">
              <div className="card-heading review-heading">
                <div><h2 tabIndex={-1} ref={reviewHeading}>Review the details</h2><p>Choose which details go into your brief.</p></div>
                {suggestions.length > 0 && <span className="pending-count">{suggestions.length} to review</span>}
              </div>
              <p className="status" role="status">{status}</p>
              {analysis && analysis.urgent.length > 0 && <div className="callout urgent-callout" role="alert">
                <strong><AlertTriangle size={16} aria-hidden="true" /> This may need urgent care</strong>
                <p>You wrote <q>{analysis.urgent[0].source}</q>. If pain is severe or getting worse, or you have fainted, are bleeding very heavily, have a fever, or might be pregnant, get urgent care now rather than waiting for an appointment.</p>
              </div>}
              {analysis && analysis.crisis.length > 0 && <div className="callout support-callout" role="alert">
                <strong><Heart size={16} aria-hidden="true" /> You don’t have to carry this alone</strong>
                <p>If you’re thinking about hurting yourself, please talk to someone now. In the US call or text <strong>988</strong>. In the UK and Ireland, Samaritans: <strong>116 123</strong>. Under 19 in the UK, Childline: <strong>0800 1111</strong>. In an emergency, call your local emergency number.</p>
              </div>}
              {visibleDetails.length > 0 && <ul className="detail-list">
                {visibleDetails.map(({ id, label, detail, suggestion }) => <li className="detail-row" data-kind={id} key={id}>
                  <div className="detail-content">
                    <strong>{label}</strong>
                    <p>{detail?.value ?? suggestion?.value}</p>
                    {suggestion && <>
                      <p className="suggestion-source"><q>{suggestion.source}</q></p>
                      {!simple && <p className="source-method">{suggestion.method === 'rule' ? 'Phrase rule' : 'Local model'} · characters {suggestion.start}–{suggestion.end}{suggestion.evidence.length > 0 && ' · ' + suggestion.evidence.slice(0, 3).join(', ')}</p>}
                    </>}
                  </div>
                  <div className="detail-actions">
                    <button type="button" className="icon-button" aria-label={'Edit ' + label} onClick={() => {
                      if (detail) setEditor(detail);
                      else if (suggestion) setEditor(suggestion);
                    }}><PenLine size={15} aria-hidden="true" /></button>
                    {detail ? <>
                      <span className="added-indicator"><Check size={15} aria-hidden="true" /> Added</span>
                      <button type="button" className="icon-button" aria-label={'Remove ' + label} onClick={() => {
                        setDraft(current => ({ ...current, details: current.details.filter(item => item.kind !== id) }));
                        if (editor?.kind === id) setEditor(null);
                        setStatus('Detail removed from the visit brief.');
                        reviewHeading.current?.focus();
                      }}><X size={16} aria-hidden="true" /></button>
                    </> : suggestion && <>
                      <button type="button" className="icon-button" aria-label={'Dismiss ' + label} onClick={() => dismissSuggestion(suggestion)}><X size={17} aria-hidden="true" /></button>
                      <button type="button" className="button confirm-button" aria-label={'Confirm ' + label + ': ' + suggestion.value} onClick={() => storeDetail(suggestion)}>
                        <Check size={15} aria-hidden="true" /> Confirm
                      </button>
                    </>}
                  </div>
                </li>)}
              </ul>}
              {!visibleDetails.length && <p className="empty-details">{noteChanged ? 'Select Analyze note to review your updated note.' : 'Add a detail by hand or start with a note above.'}</p>}
              {editor && <form className="detail-editor" onSubmit={editDetail}>
                {editor.manual && <>
                <label htmlFor="detail-kind">Detail type</label>
                <select id="detail-kind" value={editor.kind} onChange={event => setEditor({ ...editor, kind: event.target.value as SymptomKind })}>
                  {symptomKinds.filter(({ id }) => !details.some(detail => detail.kind === id)).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                </select></>}
                {editor.source && <p className="source-note">From your note <q>{editor.source}</q></p>}
                <label htmlFor="detail-value">Detail to include</label>
                <input autoFocus id="detail-value" required maxLength={detailLimit} value={editor.value} onChange={event => setEditor({ ...editor, value: event.target.value })} />
                <div className="action-row">
                  <button className="button primary" type="submit" disabled={!editor.value.trim()}>Save detail</button>
                  <button className="button quiet" type="button" onClick={() => { setEditor(null); reviewHeading.current?.focus(); }}>Cancel</button>
                </div>
              </form>}
              {!editor && details.length < symptomKinds.length && <button type="button" className="button quiet manual-button" onClick={() => {
                const next = symptomKinds.find(kind => !details.some(detail => detail.kind === kind.id)) ?? symptomKinds[0];
                setEditor({ kind: next.id, value: '', manual: true });
              }}><Plus size={17} aria-hidden="true" /> Add a detail by hand</button>}
              {analysis && analysis.abstentions.length > 0 && <details className="history-group abstentions">
                <summary>Held back for review <span>{analysis.abstentions.length} excerpts</span></summary>
                <ul className="plain-list">{analysis.abstentions.map(item => <li key={item.start}><q>{item.source}</q><span>{item.reason}</span></li>)}</ul>
              </details>}
            </section>
          </>}

          {screen === 'dismissals' && <WhenTheySay details={details} questions={questions} onAsk={question => {
            const index = questions.findIndex(value => !value.trim());
            if (index >= 0) setQuestion(index, question);
          }} />}
          {screen === 'visits' && <Visits visits={visits} questions={questions} onChange={value => setField('visits', value)} onNavigate={next => navigate(next)} onAsk={question => {
            const index = questions.findIndex(value => !value.trim());
            if (index >= 0) setQuestion(index, question);
          }} />}
          {screen === 'history' && <History answers={answers} onAnswer={(key, value) => setDraft(current => ({ ...current, answers: { ...current.answers, [key]: value } }))} simple={simple} />}
          {screen === 'diary' && <Diary entries={diary} onChange={value => setField('diary', value)} onLoadExample={() => setField('diary', exampleDiary)} />}
          {screen === 'trends' && <Trends diary={diary} answers={answers} />}
          {screen === 'patterns' && <Patterns details={details} answers={answers} diary={diary} onNavigate={next => navigate(next)} />}
          {screen === 'lab' && <ModelLab onTry={value => { changeNote(value); navigate('note'); }} />}
          {screen === 'evidence' && <Research />}
          {visited.includes('instruments') && <div hidden={screen !== 'instruments'}><Instruments /></div>}
          {visited.includes('review') && <div hidden={screen !== 'review'}><ValidationReview /></div>}
          {visited.includes('sync') && <div hidden={screen !== 'sync'}><SyncPanel draft={draft} options={options} onRestore={next => {
            generation.current++;
            setDraftEpoch(value => value + 1);
            setDraft(next);
            setSuggestions([]);
            setAnalysis(null);
            setOptions(initialBriefOptions);
            setProcessing(false);
            setEditor(null);
            setStatus('');
            setNoteChanged(Boolean(next.note.trim()));
          }} /></div>}
          {screen === 'data' && <section className="card data-panel">
            <div className="card-heading"><div><h2>This device</h2><p>Your notes, diary and brief are stored only in this browser. Dismissed has no account and sends nothing to a server.</p></div></div>
            <label className="check-option"><input type="checkbox" checked={remember} onChange={event => {
              const checked = event.target.checked;
              if (!writeDraft(checked && !example ? draft : null) || !writeSavePreference(checked)) { setStorageMessage('The browser blocked that storage change.'); return; }
              setRemember(checked);
              setStorageMessage(checked ? 'Your draft will be here next time you open Dismissed in this browser.' : 'The saved copy has been deleted. Your draft now lasts until you close this tab.');
            }} /> Save and resume on this browser</label>
            <label className="check-option"><input type="checkbox" checked={simple} onChange={event => setSimple(event.target.checked)} /> Plain-language mode</label>
            <label className="check-option"><input type="checkbox" checked={reminder} onChange={event => setReminder(event.target.checked)} /> Show a daily reminder when I open Diary</label>
            <p className="research-note">Anyone who can open this browser profile can open a saved draft. On a shared or checked device, turn saving off and use Quick exit (or press Esc twice) to leave fast. Dictation, if you choose your browser’s service, is the one thing that leaves the device.</p>
            <div className="action-row">
              <button className="button primary" type="button" onClick={() => downloadFile(new Blob([JSON.stringify({ ...draft, schemaVersion: 2 }, null, 2)], { type: 'application/json' }), 'dismissed-data.json')}>Export my data</button>
              <button className="button quiet" type="button" onClick={() => confirmReset('blank')}>Delete everything</button>
              <button className="button quiet" type="button" onClick={() => confirmReset('example')}>Explore an example</button>
            </div>
            <p className="status" role="status">{storageMessage}</p>
          </section>}

          {screen === 'brief' && <><section className="card">
            <div className="card-heading">
              
              <div><h2>Make the brief yours</h2><p>Decide what you want to lead with and what you want to ask.</p></div>
            </div>
            <div className="brief-editor">
              <label htmlFor="concern">Main concern</label>
              <textarea id="concern" value={concern} maxLength={180} onChange={event => setField('concern', event.target.value)} placeholder="What is the most important thing to talk about?" />
              <fieldset>
                <legend>Questions for your visit</legend>
                {questions.map((question, index) => <label className="question-field" key={index}>
                  <span aria-hidden="true">{index + 1}.</span>
                  <span className="visually-hidden">Question {index + 1}</span>
                  <input value={question} maxLength={questionLimit} onChange={event => setQuestion(index, event.target.value)} placeholder="Optional question" />
                </label>)}
              </fieldset>
              <button className="button quiet" type="button" onClick={() => {
                const suggestions = buildQuestions(draft).filter(question => !questions.some(value => value.trim() === question));
                setField('questions', questions.map(question => question.trim() ? question : suggestions.shift() ?? ''));
              }}>Suggest questions for blank fields</button>
              <fieldset>
                <legend>Include in your brief</legend>
                <label className="check-option"><input type="checkbox" checked={options.details} onChange={event => setOptions({ ...options, details: event.target.checked })} /> Confirmed details and up to two guided-history answers</label>
                <label className="check-option"><input type="checkbox" checked={options.visits} onChange={event => setOptions({ ...options, visits: event.target.checked })} /> Previous visits and what was tried</label>
                <label className="check-option"><input type="checkbox" checked={options.patterns} onChange={event => setOptions({ ...options, patterns: event.target.checked })} /> Patterns to discuss, with their limits</label>
                <label className="check-option"><input type="checkbox" checked={options.diary} onChange={event => setOptions({ ...options, diary: event.target.checked })} /> Diary summary</label>
                {options.diary && <>
                  <label className="check-option"><input type="checkbox" checked={options.chart} onChange={event => setOptions({ ...options, chart: event.target.checked })} /> Pain by cycle day chart</label>
                  <label className="check-option"><input type="checkbox" checked={options.notes} onChange={event => setOptions({ ...options, notes: event.target.checked })} /> Up to two recent diary notes</label>
                  <div className="form-grid">
                    <label>From <input type="date" min="0001-01-01" max={options.to || '9999-12-31'} value={options.from} onChange={event => { if (!event.target.validity.valid) return; setOptions({ ...options, from: event.target.value }); }} /></label>
                    <label>Through <input type="date" min={options.from || '0001-01-01'} max="9999-12-31" value={options.to} onChange={event => { if (!event.target.validity.valid) return; setOptions({ ...options, to: event.target.value }); }} /></label>
                  </div>
                </>}
              </fieldset>
            </div>
          </section><Prep checked={prep} onChange={value => setField('prep', value)} /></>}
        </div>
        {showBrief && <Brief concern={concern} details={details} diary={diary} questions={questions} answers={answers} visits={visits} options={options}
          onEdit={screen === 'brief' ? undefined : () => navigate('brief')} />}
      </div>
      </div>
    </main>

    <SupportLetter />
    <footer className="site-footer shell">
      <LockKeyhole size={15} aria-hidden="true" />
      <p>Appointment preparation, not a diagnosis. {example ? 'You are viewing an example.' : remember ? 'Saved only on this device.' : 'Not saved. Closing this tab clears it.'}</p>
    </footer>

    <dialog ref={resetDialog} className="reset-dialog" aria-labelledby="reset-title">
      <h2 id="reset-title">{resetIntent === 'example' ? 'Open the example?' : 'Delete everything?'}</h2>
      <p>{resetIntent === 'example' ? 'Saving is off, so your current draft will be lost when the example opens.' : 'Your note, diary, history answers and brief will be deleted from this device.'}</p>
      <div className="action-row">
        <button className="button quiet" type="button" autoFocus onClick={() => resetDialog.current?.close()}>Cancel</button>
        <button className="button primary" type="button" onClick={resetDraft}>{resetIntent === 'example' ? 'Open example' : 'Delete'}</button>
      </div>
    </dialog>
  </>;
}

const root = createRoot(document.getElementById('root')!);
let portalOpening = 0;
function showRoute() {
  const fragment = window.location.hash.slice(1);
  if (fragment.startsWith('dismissed-share-')) {
    const invite = parseKeys('share', fragment);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    root.render(<StrictMode><ClinicianPortal key={++portalOpening} invite={invite} /></StrictMode>);
  } else {
    root.render(<StrictMode><App /></StrictMode>);
  }
}
showRoute();
window.addEventListener('hashchange', () => {
  if (window.location.hash.startsWith('#dismissed-share-')) showRoute();
});

if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  void navigator.serviceWorker.register(new URL('./sw.js', window.location.href)).catch(() => {
    // Online functionality is available if this host blocks service workers.
  });
}
