import { Heart, Mail, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { createNoteBag } from './supportNotes';
import { Garden } from './Garden';

// A letter that opens from the corner. Every click on it reveals a new note of support.
export function SupportLetter() {
  const next = useRef(createNoteBag());
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [count, setCount] = useState(0);

  function another() {
    setNote(next.current());
    setCount(value => value + 1);
  }

  // The garden stands on the button: the button is its floor.
  return <div className="letter-dock">
    {open && <section className="letter" role="dialog" aria-label="A note for you">
      <button type="button" className="icon-button letter-close" aria-label="Close the letter" onClick={() => setOpen(false)}><X size={16} aria-hidden="true" /></button>
      <p className="letter-to">Dear you,</p>
      <button type="button" className="letter-body" onClick={another} aria-describedby="letter-hint">
        <span key={count} className="letter-note" aria-live="polite">{note}</span>
      </button>
      <p className="letter-sign">With care, <span>Dismissed</span><Heart size={14} aria-hidden="true" /></p>
      <p id="letter-hint" className="letter-hint">Tap the letter for another note</p>
      <p className="letter-help">Struggling right now? In the US call or text <strong>988</strong>. In the UK and Ireland, Samaritans: <strong>116 123</strong>. Under 19 in the UK, Childline: <strong>0800 1111</strong>. In an emergency, call your local emergency number.</p>
    </section>}
    <Garden />
    <button type="button" className="letter-button" aria-label={open ? 'Close note' : 'A note for you'} aria-expanded={open} onClick={() => { if (!open) another(); setOpen(!open); }}>
      <Mail size={16} aria-hidden="true" /> <span className="letter-label">{open ? 'Close note' : 'A note for you'}</span>
    </button>
  </div>;
}
