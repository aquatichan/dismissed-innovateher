import { Download, FileText, PenLine, Printer, Share2 } from 'lucide-react';
import { useState } from 'react';
import { downloadFile } from './data';
import { answeredCount, historyItems, type HistoryAnswers } from './History';
import { shortDate, symptomKinds, type Detail, type DiaryEntry } from './model';
import { chartPoints, findPatterns, shortLimits, type ChartPoint } from './patternRules';
import { PainChart } from './PainChart';
import { visitBriefLines, type Visit } from './visitLog';

export type BriefOptions = { visits: boolean; details: boolean; diary: boolean; notes: boolean; patterns: boolean; chart: boolean; from: string; to: string };
export const initialBriefOptions: BriefOptions = { visits: true, details: true, diary: true, notes: false, patterns: true, chart: true, from: '', to: '' };
export type BriefInput = {
  concern: string;
  details: Detail[];
  diary: DiaryEntry[];
  questions: string[];
  answers: HistoryAnswers;
  visits?: Visit[];
  options: BriefOptions;
};

export function summarizeBrief({ concern, details, diary, questions, answers, visits = [], options }: BriefInput) {
  const visitLines = options.visits ? visitBriefLines(visits) : [];
  const entries = options.diary ? diary.filter(entry => (!options.from || entry.date >= options.from) && (!options.to || entry.date <= options.to)) : [];
  const reported = options.details ? symptomKinds.flatMap(({ id, label }) => {
    const detail = details.find(item => item.kind === id);
    return detail ? [{ label, value: detail.value }] : [];
  }) : [];
  const asked = questions.map(question => question.trim()).filter(Boolean);
  const readiness = concern.trim() || visitLines.length || reported.length || entries.length || asked.length || (options.details && answeredCount(answers));
  const rated = entries.flatMap(entry => entry.pain === null ? [] : [entry.pain]);
  const impactDays = entries.filter(entry => entry.impact).length;
  const answered = (key: 'bowel' | 'bladder' | 'sex', label: string) => {
    const yes = entries.filter(entry => entry[key] === 'Yes').length;
    return yes ? label + ' recorded on ' + yes + ' of ' + entries.filter(entry => entry[key]).length + ' days with an answer.' : '';
  };
  const diaryRange = entries.length > 1 ? shortDate(entries[0].date) + ' – ' + shortDate(entries[entries.length - 1].date)
    : entries.length ? shortDate(entries[0].date) : '';
  const diaryLines = entries.length ? [
    entries.length + ' logged ' + (entries.length === 1 ? 'day' : 'days') + ' · ' + diaryRange,
    rated.length > 0 ? 'Pain ' + (Math.min(...rated) === Math.max(...rated) ? Math.min(...rated) : Math.min(...rated) + '–' + Math.max(...rated)) + '/10 on ' + rated.length + ' rated ' + (rated.length === 1 ? 'day.' : 'days.') : '',
    impactDays ? 'Daily impact recorded on ' + impactDays + ' of ' + entries.length + ' logged days.' : '',
    answered('bowel', 'Pain when pooing'),
    answered('bladder', 'Pain when peeing'),
    answered('sex', 'Pain during or after sex'),
    ...(options.notes ? entries.filter(entry => entry.notes).slice(-2).map(entry => shortDate(entry.date) + ' · ' + entry.notes) : []),
  ].filter(Boolean) : ['No diary entries included.'];
  const priorityKeys = ['onset', 'treatments', 'response', 'priority'];
  const prioritizedHistory = [...priorityKeys, ...historyItems.map(([key]) => key).filter(key => !priorityKeys.includes(key))];
  const notableHistory = options.details ? prioritizedHistory.flatMap(key => {
    const prompt = historyItems.find(([itemKey]) => key === itemKey)?.[1];
    return prompt && answers[key]?.trim() ? [prompt + ' ' + answers[key].trim()] : [];
  }).slice(0, 2) : [];
  const matched = options.patterns ? findPatterns({ details: options.details ? details : [], answers: options.details ? answers : {}, diary: entries }) : [];
  const patternLines = matched.slice(0, 4).map(pattern => pattern.title + ' · ' + pattern.evidence[0]);
  if (matched.length > 4) patternLines.push('+' + (matched.length - 4) + ' more in the app');
  const chart: ChartPoint[] = options.diary && options.chart ? chartPoints(entries) : [];
  const sections = [
    { heading: 'Main concern', lines: concern.trim() ? [concern.trim()] : [] },
    { heading: 'Previous visits', lines: visitLines },
    { heading: 'Patterns to discuss', lines: patternLines },
    { heading: 'Recalled symptoms and impact', lines: reported.map(item => item.label + ' · ' + item.value) },
    { heading: 'Guided history', lines: notableHistory },
    { heading: 'Diary coverage', lines: options.diary ? diaryLines : [] },
    { heading: 'Questions I want to ask', lines: asked.map((line, i) => (i + 1) + '. ' + line) },
  ].filter(section => section.lines.length);
  const footer = 'Patient-reported appointment preparation, not a diagnosis. ' + (patternLines.length ? shortLimits + ' Pattern sources: NICE NG73/NG88, 2023 International PCOS Guideline.' : 'Next steps belong in a conversation with your healthcare team.');

  return { ready: Boolean(readiness), sections, footer, chart };
}

export function Brief({ onEdit, ...input }: BriefInput & { onEdit?: () => void }) {
  const { ready: readiness, sections, footer, chart } = summarizeBrief(input);
  const [exportMessage, setExportMessage] = useState('');
  const [working, setWorking] = useState(false);

  async function exportPdf(share = false) {
    setWorking(true);
    setExportMessage('');
    try {
      const { createBriefPdf } = await import('./pdf');
      const file = new File([createBriefPdf(sections, footer, chart)], 'dismissed-visit-brief.pdf', { type: 'application/pdf' });
      if (share && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'Visit brief' }); }
        catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          downloadFile(file, file.name);
          setExportMessage('Share sheet unavailable. PDF downloaded instead.');
        }
      } else {
        downloadFile(file, file.name);
        setExportMessage(share ? 'Share sheet unavailable. PDF downloaded instead.' : 'PDF ready.');
      }
    } catch {
      setExportMessage('PDF download failed. You can use Print to save the brief.');
    } finally { setWorking(false); }
  }

  return <aside className="brief-panel" aria-label="Visit brief preview">
    <div className="preview-bar">
      <h2><FileText size={17} aria-hidden="true" /> Visit brief</h2>
      {onEdit ? <button type="button" className="button quiet preview-edit" onClick={onEdit}><PenLine size={14} /> Edit brief</button> : <span>Live preview</span>}
    </div>
    <article className="paper" id="visit-paper" aria-labelledby="paper-title">
      <header className="paper-header">
        <p className="paper-origin">Dismissed <span aria-hidden="true">·</span> prepared by the patient</p>
        <h3 id="paper-title">Patient-prepared visit brief</h3>
        <p>For discussion at your appointment</p>
      </header>
      {!readiness && <section className="paper-section"><h4>Main concern</h4><p>Add a main concern or confirm a detail to get started.</p></section>}
      {sections.map(({ heading, lines }) => <section className="paper-section" key={heading}>
        <h4>{heading}</h4>
        {lines.map((line, index) => <p key={index}>{line}</p>)}
        {heading === 'Diary coverage' && chart.length > 1 && <PainChart points={chart} compact />}
      </section>)}
      <footer className="paper-footer">{footer}</footer>
    </article>
    <div className="export-actions">
      <button className="print-button button" type="button" disabled={!readiness || working} onClick={() => void exportPdf()}>
        <Download size={17} /> Download PDF
      </button>
      <button className="button quiet" type="button" disabled={!readiness} onClick={() => window.print()}><Printer size={16} /> Print</button>
      <button className="button quiet" type="button" disabled={!readiness || working} onClick={() => void exportPdf(true)}><Share2 size={16} /> Share</button>
    </div>
    {exportMessage && <p className="voice-status" role="status">{exportMessage}</p>}
  </aside>;
}
