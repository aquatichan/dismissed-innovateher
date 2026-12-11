import { ImagePlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function ImageImport({ onText }: { onText: (text: string) => void }) {
  const [status, setStatus] = useState('');
  const [working, setWorking] = useState(false);
  const [recognized, setRecognized] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  return <>
    <input className="visually-hidden" tabIndex={-1} aria-label="Upload a screenshot of your notes" ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={async event => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8_000_000) {
        setStatus('Choose a PNG, JPEG, or WebP image smaller than 8 MB.');
        return;
      }
      setWorking(true);
      setRecognized('');
      setStatus('Starting local text reader…');
      try {
        const { readNoteImage } = await import('./imageReader');
        const text = await readNoteImage(file, value => { if (mounted.current) setStatus(value); });
        if (!mounted.current) return;
        if (text) setRecognized(text);
        setStatus(text ? 'Check the recognized text against the image before inserting.' : 'No readable text found.');
      } catch {
        if (mounted.current) setStatus('Image reading failed. You can enter the note manually.');
      } finally {
        if (mounted.current) setWorking(false);
      }
    }} />
    <button type="button" className="button quiet" onClick={() => fileInput.current?.click()} disabled={working}><ImagePlus size={17} /> Scan image</button>
    <span className="voice-status" role="status">{status}</span>
    {recognized && <div className="guided-box ocr-result">
      <label htmlFor="ocr-result">Recognized text</label>
      <textarea id="ocr-result" rows={3} value={recognized} onChange={event => setRecognized(event.target.value)} />
      <button type="button" className="button quiet" onClick={() => { onText(recognized); setRecognized(''); setStatus('Text inserted.'); }}>Replace note with this text</button>
      <button type="button" className="button quiet" onClick={() => { setRecognized(''); setStatus('Image text discarded.'); }}>Discard</button>
    </div>}
  </>;
}
