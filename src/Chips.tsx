// Tap-to-pick choices. A radio group underneath, so keyboard and screen readers work as usual.
// Selecting the current choice again clears it, matching "Not recorded".
export function Chips<T extends string>({ legend, name, value, options, onChange }: {
  legend: string; name: string; value: T | ''; options: readonly T[]; onChange: (value: T | '') => void;
}) {
  return <fieldset className="chips">
    <legend>{legend}</legend>
    <div className="chip-row">
      {options.map(option => <label key={option} className={'chip' + (value === option ? ' selected' : '')}>
        <input type="radio" name={name} value={option} checked={value === option}
          onChange={() => onChange(option)} onClick={() => { if (value === option) onChange(''); }} />
        {option}
      </label>)}
    </div>
  </fieldset>;
}
