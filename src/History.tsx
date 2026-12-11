import { BookOpen, Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';

// Original appointment-prep prompts. These are not a reproduction or a validated scale.
export const historyGroups = [
  { title: 'Timing and bleeding', items: [
    ['onset', 'When did you first notice the problem?'],
    ['firstPeriod', 'About how many years ago was your first period?'],
    ['regularity', 'How far apart have your periods been?'],
    ['days', 'How many days does bleeding usually last?'],
    ['flow', 'What do you notice on your heaviest days?'],
    ['spotting', 'Have you noticed bleeding between periods?'],
  ] },
  { title: 'Pain and other symptoms', items: [
    ['location', 'Where do you feel pain?'],
    ['periodPain', 'When does pain start and stop relative to bleeding?'],
    ['between', 'Does pain happen between periods?'],
    ['bowelPain', 'Does it hurt to poo? When does it happen?'],
    ['bladderPain', 'Does it hurt to pee? When does it happen?'],
    ['sexPain', 'If it applies to you, do you get deep pain during or after sex?'],
    ['digestive', 'Have you noticed belly swelling, nausea, or other digestive changes?'],
    ['energy', 'Have you noticed unusual tiredness?'],
  ] },
  { title: 'Daily life', items: [
    ['school', 'Have you missed school, work, or practice?'],
    ['sleep', 'How has this affected your sleep?'],
    ['movement', 'What activities have you changed or stopped?'],
    ['social', 'Has it affected time with friends or family?'],
    ['support', 'Who or what helps on a difficult day?'],
  ] },
  { title: 'Health history and care', items: [
    ['treatments', 'What have you tried to feel better?'],
    ['response', 'What helped or caused problems?'],
    ['visits', 'What happened at earlier visits about these symptoms?'],
    ['tests', 'Are there any prior tests or results you want to bring?'],
    ['family', 'Is there family health history you want to mention?'],
    ['cysts', 'Has a clinician ever told you that you had an ovarian cyst?'],
    ['cycleChange', 'Have you noticed a major change in your cycle?'],
    ['skinHair', 'Have you noticed a change in your skin or hair you want to ask about?'],
    ['priority', 'What do you most want to get out of this appointment?'],
  ] },
] as const;

export const historyItems = historyGroups.flatMap(group => [...group.items]);
export type HistoryAnswers = Record<string, string>;
export const answeredCount = (answers: HistoryAnswers) => historyItems.filter(([key]) => answers[key]?.trim()).length;

export function History({ answers, onAnswer, simple }: { answers: HistoryAnswers; onAnswer: (key: string, value: string) => void; simple: boolean }) {
  const [guide, setGuide] = useState(false);
  const answered = answeredCount(answers);
  const next = historyItems.find(([key]) => !answers[key]?.trim());
  const [skipped, setSkipped] = useState<string[]>([]);
  const guideItem = historyItems.find(([key]) => !answers[key]?.trim() && !skipped.includes(key));
  return <section className="card history-panel">
    <div className="card-heading">
      <span className="section-icon"><BookOpen size={21} /></span>
      <div><h2>Guided history</h2><p>Think about the past three months. Skip any question you prefer to discuss in person.</p></div>
    </div>
    <div className="history-summary"><span>{answered} of {historyItems.length} answered</span><progress value={answered} max={historyItems.length} aria-label="History progress" /></div>
    <button type="button" className="button quiet" onClick={() => { setGuide(!guide); setSkipped([]); }}>{guide ? 'Browse all prompts' : 'Guide me one question at a time'}</button>
    {guide && guideItem && <div className="guided-box">
      <label htmlFor="guided-answer">{guideItem[1]}</label>
      <GuidedAnswer key={guideItem[0]} onSave={value => onAnswer(guideItem[0], value)} onSkip={() => setSkipped([...skipped, guideItem[0]])} />
    </div>}
    {guide && !guideItem && <p className="status">{next ? 'You reached the end. You can edit or fill skipped items below.' : 'All prompts answered.'}</p>}
    {!guide && historyGroups.map((group, index) => <details className="history-group" key={group.title} open={index === 0 || undefined}>
      <summary>{group.title}<span>{group.items.filter(([key]) => answers[key]?.trim()).length}/{group.items.length} <ChevronDown size={15} /></span></summary>
      {group.items.map(([key, prompt]) => <label key={key} className="history-question">{prompt}<input placeholder="Optional" maxLength={100} value={answers[key] ?? ''} onChange={event => onAnswer(key, event.target.value)} /></label>)}
    </details>)}
    {!simple && <p className="research-note">Original visit prompts inspired by the history categories in published endometriosis research. <a href="https://pubmed.ncbi.nlm.nih.gov/22657249/" target="_blank" rel="noreferrer">Study methods</a></p>}
  </section>;
}

function GuidedAnswer({ onSave, onSkip }: { onSave: (value: string) => void; onSkip: () => void }) {
  const [value, setValue] = useState('');
  return <form onSubmit={event => { event.preventDefault(); if (value.trim()) onSave(value.trim()); }}>
    <input id="guided-answer" autoFocus value={value} maxLength={100} onChange={event => setValue(event.target.value)} />
    <div className="action-row">
      <button className="button primary" disabled={!value.trim()}><Check size={16} /> Save and continue</button>
      <button className="button quiet" type="button" onClick={onSkip}>Skip</button>
    </div>
  </form>;
}
