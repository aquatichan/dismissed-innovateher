import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type LocalSpeech = {
  lang: string;
  processLocally: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

type Recognizer = {
  new(): LocalSpeech;
  available?(options: { langs: string[]; processLocally: boolean }): Promise<string>;
  install?(options: { langs: string[]; processLocally: boolean }): Promise<boolean>;
};

export function LocalVoice({ onTranscript }: { onTranscript: (text: string) => void }) {
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState('');
  const [installable, setInstallable] = useState(false);
  const [checking, setChecking] = useState(false);
  const active = useRef<LocalSpeech | null>(null);
  const mounted = useRef(true);
  const Constructor = (window as Window & { SpeechRecognition?: Recognizer }).SpeechRecognition;
  const options = { langs: ['en-US'], processLocally: true };

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; active.current?.abort(); };
  }, []);

  async function start() {
    if (!Constructor?.available) {
      setStatus('On-device dictation is unavailable in this browser. You can type or use your device’s keyboard dictation.');
      return;
    }
    setChecking(true);
    try {
      const availability = await Constructor.available(options);
      if (!mounted.current) return;
      if (availability !== 'available') {
        setInstallable((availability === 'downloadable' || availability === 'downloading') && Boolean(Constructor.install));
        setStatus('An on-device English speech pack is required.');
        return;
      }
      const recognition = new Constructor();
      if (!('processLocally' in recognition)) {
        setStatus('This browser cannot guarantee on-device dictation.');
        return;
      }
      recognition.lang = 'en-US';
      recognition.processLocally = true;
      recognition.onresult = event => { if (mounted.current) onTranscript(event.results[0][0].transcript); };
      recognition.onerror = () => { if (mounted.current) setStatus('Dictation stopped. Check microphone access or type instead.'); };
      recognition.onend = () => { if (mounted.current) { active.current = null; setRecording(false); } };
      active.current = recognition;
      recognition.start();
      setRecording(true);
      setStatus('Listening on this device…');
    } catch {
      if (mounted.current) setStatus('Dictation could not start. You can type instead.');
    } finally {
      if (mounted.current) setChecking(false);
    }
  }

  return <div className="voice-area">
    <button type="button" className="button quiet" disabled={checking} onClick={() => {
      if (recording) active.current?.stop();
      else void start();
    }}>{recording ? <Square size={16} /> : <Mic size={16} />}{recording ? 'Stop' : 'Dictate'}</button>
    {installable && <button type="button" className="button quiet" disabled={checking} onClick={async () => {
      setChecking(true);
      try {
        const installed = await Constructor?.install?.(options);
        setStatus(installed ? 'English pack ready. Select Dictate to start.' : 'The English pack could not be installed.');
        if (installed) setInstallable(false);
      } catch { setStatus('The English pack could not be installed.'); }
      finally { setChecking(false); }
    }}>Install English speech pack</button>}
    <span className="voice-status" role="status">{status}</span>
  </div>;
}
