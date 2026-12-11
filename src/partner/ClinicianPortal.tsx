import { useEffect, useState } from 'react';
import { FileText, LockKeyhole, Printer } from 'lucide-react';
import { openShare } from './api';
import { unseal, type Keys } from './crypto';
import { isPortalSnapshot, type PortalSnapshot } from './portalSnapshot';

export function ClinicianPortal({ invite }: { invite: Keys | null }) {
  const [plaintext, setPlaintext] = useState<{ data: PortalSnapshot; expires: number }>();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(invite ? '' : 'This clinician link is invalid.');

  useEffect(() => {
    if (!plaintext) return;
    const timer = setTimeout(() => {
      setPlaintext(undefined);
      setStatus('This link has expired.');
    }, Math.max(0, plaintext.expires - Date.now()));
    return () => clearTimeout(timer);
  }, [plaintext]);

  async function open() {
    if (!invite || !window.isSecureContext || !crypto.subtle) {
      setStatus('A valid link on HTTPS or localhost is required.');
      return;
    }
    setBusy(true);
    setStatus('');
    try {
      const { envelope, expires } = await openShare(invite);
      const data = await unseal(envelope, invite, 'share', 1);
      if (!isPortalSnapshot(data)) throw new Error('This brief format is unsupported.');
      if (expires <= Date.now()) throw new Error('This link has expired.');
      setPlaintext({ data, expires });
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Could not open the brief.'); }
    finally { setBusy(false); }
  }

  return <main className="clinician-portal">
    <header className="portal-header">
      <span className="section-icon"><FileText size={23} /></span>
      <div><h1>Clinician view</h1><p>Patient-prepared visit brief · fictional demo</p></div>
    </header>
    {!plaintext ? <section className="card">
      <p>This link grants read-only access to the selected brief. Opening it decrypts the brief in this browser.</p>
      <div className="action-row">
        <button type="button" className="button primary" disabled={busy || !invite} onClick={() => void open()}><LockKeyhole size={16} /> {busy ? 'Opening…' : 'Open brief'}</button>
      </div>
      <p className="status" role="status">{status}</p>
    </section> : <>
      <article className="paper" id="visit-paper" aria-labelledby="portal-paper-title">
        <header className="paper-header"><p className="paper-origin">DISMISSED / FICTIONAL DEMO</p><h3 id="portal-paper-title">Patient-prepared visit brief</h3>
          <p>Prepared {new Date(plaintext.data.prepared).toLocaleDateString()}</p></header>
        {plaintext.data.sections.map((section, index) => <section className="paper-section" key={index}>
          <h4>{section.heading}</h4>{section.lines.map((line, index) => <p key={index}>{line}</p>)}
        </section>)}
        <footer className="paper-footer">{plaintext.data.footer}</footer>
      </article>
      <div className="action-row portal-controls">
        <button type="button" className="button primary" onClick={() => window.print()}><Printer size={17} /> Print brief</button>
        <button type="button" className="button quiet" onClick={() => { setPlaintext(undefined); setStatus('Brief closed.'); }}>Close brief</button>
        <span className="research-note">Link expires {new Date(plaintext.expires).toLocaleString()}</span>
      </div>
    </>}
  </main>;
}
