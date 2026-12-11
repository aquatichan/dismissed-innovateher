import { ArrowRight } from 'lucide-react';
import { clinicalReading, translationExamples } from './dismissals';
import type { Detail, SymptomKind } from './model';

type Pair = { said: string; kind: SymptomKind };

// The home moment: her words on the left, how a clinician reads them on the right, with the
// document that says so. Uses her confirmed details, or labelled examples when there are none.
export function Translation({ details }: { details: Detail[] }) {
  const own: Pair[] = details.map(detail => ({ said: detail.value, kind: detail.kind }));
  const pairs = own.length ? own.slice(0, 3) : translationExamples;
  return <div className="translation" aria-label={own.length ? 'Your words, read clinically' : 'Example of how notes are read'}>
    <div className="translation-head" aria-hidden="true"><span>{own.length ? 'You said' : 'Someone might say'}</span><span>A clinician reads</span></div>
    <ul>
      {pairs.map(pair => {
        const reading = clinicalReading[pair.kind];
        return <li key={pair.kind} data-kind={pair.kind}>
          <q className="translation-said">{pair.said}</q>
          <ArrowRight size={16} aria-hidden="true" className="translation-arrow" />
          <div className="translation-reads"><strong>{reading.reads}</strong><span className="research-source">{reading.source.label}</span></div>
        </li>;
      })}
    </ul>
    {own.length > 3 && <p className="translation-more">+{own.length - 3} more on your brief</p>}
  </div>;
}
