import { useState } from 'react';
import { CalendarDays, ChartNoAxesCombined, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { shortDate, type DiaryEntry } from './model';
import { answeredCount, historyItems, type HistoryAnswers } from './History';
import { CycleRing } from './CycleRing';
import { chartPoints } from './patternRules';

const ratio = (entries: DiaryEntry[], key: 'bowel' | 'bladder') => entries.some(entry => entry[key]) ? entries.filter(entry => entry[key] === 'Yes').length + '/' + entries.filter(entry => entry[key]).length : '—';
const weekdayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function Trends({ diary, answers }: { diary: DiaryEntry[]; answers: HistoryAnswers }) {
  const initialMonth = diary.at(-1)?.date.slice(0, 7) ?? new Date().toISOString().slice(0, 7);
  const [chosenMonth, setChosenMonth] = useState<string>();
  const month = chosenMonth ?? initialMonth;
  const rated = diary.filter(entry => entry.pain !== null);
  const cycleRated = rated.filter(entry => entry.cycleDay !== null);
  const visible = cycleRated.length > 0 ? cycleRated : rated;
  const maxDay = Math.max(1, ...cycleRated.map(entry => entry.cycleDay ?? 0));
  const beginning = new Date(month + '-01T00:00:00Z');
  const end = new Date(beginning);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  const days = end.getUTCDate();
  const monthName = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(beginning);
  const shiftMonth = (step: number) => {
    const date = new Date(beginning);
    date.setUTCMonth(date.getUTCMonth() + step);
    if (date.getUTCFullYear() >= 1 && date.getUTCFullYear() <= 9999) setChosenMonth(date.toISOString().slice(0, 7));
  };
  const months = [...new Set(diary.map(entry => entry.date.slice(0, 7)))];

  return <div className="editing-column">
    <section className="card ring-card">
      <CycleRing points={chartPoints(diary)} />
      <div><h2>Your cycle at a glance</h2><p>Each segment is one day of your cycle, starting with day 1 at the top. Darker means a higher average pain rating on that day. It shows when pain tends to happen, which is often the first thing a clinician asks.</p></div>
    </section>
    <section className="card trends-panel">
      <div className="card-heading">
        <div><h2>Symptoms over time</h2><p>{diary.length} days logged · {answeredCount(answers)}/{historyItems.length} history prompts answered</p></div>
      </div>
      {visible.length ? <>
        <p className="trend-label">{cycleRated.length ? 'Pain by recorded cycle day' : 'Pain across rated diary entries'}</p>
        <div className="plot" role="img" aria-label={cycleRated.length ? 'Pain rating scatter plot by cycle day' : 'Pain rating scatter plot by entry order'}>
          {[10, 5, 0].map(tick => <div className="plot-grid" key={tick} style={{ top: (100 - tick * 10) + '%' }}><span>{tick}</span></div>)}
          {visible.map((entry, i) => {
            const x = cycleRated.length ? ((entry.cycleDay ?? 1) - 1) / Math.max(1, maxDay - 1) : i / Math.max(1, visible.length - 1);
            return <span title={shortDate(entry.date) + ' · ' + entry.pain + '/10'} key={entry.date} className="plot-point" style={{ left: (4 + x * 92) + '%', top: (100 - (entry.pain ?? 0) * 10) + '%' }} />;
          })}
        </div>
        <div className="plot-caption"><span>{cycleRated.length ? 'Day 1' : 'First rated entry'}</span><span>{cycleRated.length ? 'Day ' + maxDay : 'Last rated entry'}</span></div>
        <details className="history-group"><summary>View ratings as text <ChevronDown size={15} /></summary>
          <ul className="plain-list">{visible.map(entry => <li key={entry.date}>{shortDate(entry.date)} · Pain {entry.pain}/10{entry.cycleDay !== null && ' · Cycle day ' + entry.cycleDay}</li>)}</ul>
        </details>
      </> : <p className="empty-details">Add a pain rating to see a plot.</p>}
      {months.length > 0 && <div className="month-summary" role="region" aria-label="Monthly observations">
        <table>
          <thead><tr><th scope="col">Month</th><th scope="col">Logged</th><th scope="col">Pain pooing</th><th scope="col">Pain peeing</th><th scope="col">Impact noted</th></tr></thead>
          <tbody>{months.map(item => {
            const inMonth = diary.filter(entry => entry.date.startsWith(item));
            return <tr key={item}><th scope="row">{new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(item + '-01T00:00:00Z'))}</th>
              <td>{inMonth.length}</td><td>{ratio(inMonth, 'bowel')}</td><td>{ratio(inMonth, 'bladder')}</td><td>{inMonth.filter(entry => entry.impact).length}</td></tr>;
          })}</tbody>
        </table>
        <p className="research-note">Pain counts use days when that question was answered. Blank days remain unknown.</p>
      </div>}
    </section>
    <section className="card">
      <div className="card-heading"><div><h2>Log calendar</h2><p>Marked dates have a diary entry.</p></div></div>
      <div className="calendar-control"><button type="button" className="icon-button" aria-label="Previous month" onClick={() => shiftMonth(-1)}><ChevronLeft size={18} /></button><strong aria-live="polite">{monthName}</strong><button type="button" className="icon-button" aria-label="Next month" onClick={() => shiftMonth(1)}><ChevronRight size={18} /></button></div>
      <div className="calendar-grid">
        {weekdayNames.map(name => <span className="weekday" key={name}>{name}</span>)}
        {Array.from({ length: beginning.getUTCDay() }, (_, index) => <span key={'empty' + index} />)}
        {Array.from({ length: days }, (_, index) => {
          const day = index + 1;
          const date = month + '-' + String(day).padStart(2, '0');
          const logged = diary.some(entry => entry.date === date);
          return <span key={date} className={logged ? 'logged' : ''} aria-label={shortDate(date) + (logged ? ', logged' : '')}>{day}</span>;
        })}
      </div>
    </section>
  </div>;
}
