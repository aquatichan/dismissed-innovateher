import { useState } from 'react';

const examples = {
  teen: {
    label: 'Teen example',
    fields: [
      ['Cycle pattern', 'Fictional history describes recurring long gaps. Timing since the first period is missing.'],
      ['Androgen-related findings', 'The record does not include a clinician’s exam or laboratory review.'],
      ['Ultrasound and AMH', 'Adolescent guidance leaves these out of the criteria.'],
      ['Other causes', 'No clinician assessment recorded.'],
    ],
    question: 'How should I describe my cycle pattern based on how long I have been having periods?',
  },
  adult: {
    label: 'Adult example',
    fields: [
      ['Ovulation history', 'Fictional record has irregular cycles. Clinical review is pending.'],
      ['Androgen-related findings', 'Fictional record mentions persistent skin changes. Clinical review is pending.'],
      ['Ovarian findings', 'No ultrasound or AMH result in this example. Two documented features can make this step unnecessary.'],
      ['Other causes', 'The history does not say which other causes have been checked.'],
    ],
    question: 'Which details have we established, and what else would you consider before deciding on next steps?',
  },
} as const;

export function CriteriaGuide() {
  const [selected, setSelected] = useState<keyof typeof examples>('teen');
  const { fields, question } = examples[selected];
  return <section className="research-paper">
    <h3>Walk through a fictional PMOS visit</h3>
    <p>Compare what a clinician might ask in two different age groups. Both examples have open questions.</p>
    <div className="action-row">
      {(Object.keys(examples) as (keyof typeof examples)[]).map(key =>
        <button className={key === selected ? 'button primary' : 'button quiet'} aria-pressed={key === selected}
          type="button" key={key} onClick={() => setSelected(key)}>{examples[key].label}</button>
      )}
    </div>
    <dl className="research-criteria">
      {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <div className="callout"><strong>A question to take to the appointment</strong><p>{question}</p></div>
  </section>;
}
