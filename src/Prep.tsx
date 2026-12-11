const list = [
  ['summary', 'Lead with the symptom that most affects your day.'],
  ['dates', 'Bring dates or notes about days you missed school, work, or activities.'],
  ['treatments', 'Bring a list of anything you’ve already tried and any results you want to discuss.'],
  ['questions', 'Choose the questions you want to ask and agree on when to follow up.'],
] as const;

export function Prep({ checked, onChange }: { checked: string[]; onChange: (next: string[]) => void }) {
  return <section className="card">
    <div className="card-heading"><div><h2>Before the appointment</h2><p>Choose what you want to bring or say.</p></div></div>
    {list.map(([id, label]) => <label className="check-option" key={id}>
      <input type="checkbox" checked={checked.includes(id)} onChange={event => onChange(event.target.checked ? [...checked, id] : checked.filter(item => item !== id))} /> {label}
    </label>)}
    <div className="callout"><strong>If the impact gets overlooked</strong><p>“Can we talk through what I’m missing because of these symptoms and what the next step could be?”</p></div>
  </section>;
}
