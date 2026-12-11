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
  const [offerCloud, setOfferCloud] = useState(false);
  const active = useRef<LocalSpeech | null>(null);
  const mounted = useRef(true);
  const speechWindow = window as Window & { SpeechRecognition?: Recognizer; webkitSpeechRecognition?: Recognizer };
  const Constructor = speechWindow.SpeechRecognition;
  const AnyRecognizer = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
  const options = { langs: ['en-US'], processLocally: true };

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; active.current?.abort(); };
  }, []);

  async function start() {
    if (!Constructor?.available) {
      setOfferCloud(Boolean(AnyRecognizer));
      setStatus(AnyRecognizer
        ? 'This browser can’t dictate on-device. Its own dictation sends your voice to the browser maker’s speech service.'
        : 'Dictation is unavailable in this browser. You can type or use your keyboard’s microphone key.');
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
        setOfferCloud(true);
        setStatus('This browser can’t guarantee on-device dictation. Its own dictation sends your voice to the browser maker’s speech service.');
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

  function startCloud() {
    if (!AnyRecognizer) return;
    try {
      const recognition = new AnyRecognizer();
      recognition.lang = 'en-US';
      recognition.onresult = event => { if (mounted.current) onTranscript(event.results[0][0].transcript); };
      recognition.onerror = () => { if (mounted.current) setStatus('Dictation stopped. Check microphone access or type instead.'); };
      recognition.onend = () => { if (mounted.current) { active.current = null; setRecording(false); } };
      active.current = recognition;
      recognition.start();
      setOfferCloud(false);
      setRecording(true);
      setStatus('Listening. Your browser’s speech service is transcribing.');
    } catch { setStatus('Dictation could not start. You can type instead.'); }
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
    {offerCloud && !recording && <button type="button" className="button quiet" onClick={startCloud}>Use browser dictation anyway</button>}
    <span className="voice-status" role="status">{status}</span>
  </div>;
}
