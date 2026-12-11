import { ExternalLink, Plus } from 'lucide-react';
import { dismissals } from './dismissals';
import type { Detail } from './model';

type Props = { details: Detail[]; questions: string[]; onAsk: (question: string) => void };

export function WhenTheySay({ details, questions, onAsk }: Props) {
  const kinds = new Set(details.map(detail => detail.kind));
  const matched = (ids: readonly string[]) => ids.some(id => kinds.has(id as Detail['kind']));
  const ordered = [...dismissals].sort((a, b) => Number(matched(b.kinds)) - Number(matched(a.kinds)));
  const full = questions.every(question => question.trim());
  return <div className="editing-column">
    <section className="card dismissal-intro">
      <p>Being told it’s normal is a common reason symptoms go unchecked for years. These are things people often hear, what the guidance actually says, and a calm question to bring. They are there to open a conversation, not to win an argument.</p>
    </section>
    <ul className="dismissal-list">
      {ordered.map(item => {
        const inBrief = questions.some(question => question.trim() === item.ask);
        return <li key={item.id} className="card dismissal" data-kind={item.kinds[0]}>
          <div className="dismissal-said">
            <h2>{item.said}</h2>
            {matched(item.kinds) && <span className="dismissal-match">Matches your notes</span>}
          </div>
          <p>{item.answer}</p>
          <div className="dismissal-ask">
            <span>Ask</span>
            <q>{item.ask}</q>
          </div>
          <div className="dismissal-foot">
            <div className="research-links">{item.sources.map(source => <a key={source.url} className="research-source" href={source.url} target="_blank" rel="noopener noreferrer">{source.label} <ExternalLink size={12} aria-hidden="true" /></a>)}</div>
            <button type="button" className="button quiet" disabled={inBrief || full} onClick={() => onAsk(item.ask)}>
              <Plus size={15} aria-hidden="true" /> {inBrief ? 'On your brief' : full ? 'Brief questions full' : 'Add to my brief'}
            </button>
          </div>
        </li>;
      })}
    </ul>
  </div>;
}
