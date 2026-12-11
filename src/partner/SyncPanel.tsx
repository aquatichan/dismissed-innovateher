import { Cloud, KeyRound, Link2, LockKeyhole, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { summarizeBrief, type BriefOptions } from '../Brief';
import { downloadFile, parseDraft, type Draft } from '../data';
import { createShare, createVault, eraseVault, getVault, listShares, putVault, revokeShare, type ShareRow, type VaultVersion } from './api';
import { formatKeys, generateKeys, parseKeys, seal, unseal, type Keys } from './crypto';
import { snapshotFromBrief } from './portalSnapshot';

type Connection = { keys: Keys; version: VaultVersion };

const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong.';

export function SyncPanel({ draft, options, onRestore }: { draft: Draft; options: BriefOptions; onRestore: (draft: Draft) => void }) {
  const [connection, setConnection] = useState<Connection | null>(null);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [working, setWorking] = useState(false);
  const [status, setStatus] = useState('');
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [newShare, setNewShare] = useState<{ id: string; url: string } | null>(null);
  const [hours, setHours] = useState(24);
  const [stagedRestore, setStagedRestore] = useState<{ draft: Draft; version: VaultVersion } | null>(null);
  const [confirmErase, setConfirmErase] = useState(false);
  const preview = summarizeBrief({ ...draft, options });
  const recoveryCode = connection ? formatKeys('vault', connection.keys) : '';

  async function perform(operation: () => Promise<void>) {
    setWorking(true);
    setStatus('');
    try {
      if (!window.isSecureContext || !crypto.subtle) throw new Error('Encrypted sync needs HTTPS or localhost.');
      await operation();
    } catch (error) { setStatus(errorMessage(error)); }
    finally { setWorking(false); }
  }

  async function loadShares(keys: Keys) {
    try { setShares((await listShares(keys)).links); }
    catch (error) { setStatus(errorMessage(error)); }
  }

  async function readRemote(keys: Keys) {
    const remote = await getVault(keys);
    const opened = parseDraft(await unseal(remote.envelope, keys, 'vault', remote.revision));
    if (!opened) throw new Error('This encrypted draft has an unsupported format.');
    return { draft: opened, version: { revision: remote.revision, updated: remote.updated } };
  }

  function disconnect() {
    setConnection(null);
    setRecoveryInput('');
    setShowCode(false);
    setShares([]);
    setNewShare(null);
    setStagedRestore(null);
    setConfirmErase(false);
  }

  return <div className="editing-column">
    <section className="card partner-card">
      <div className="card-heading"><span className="section-icon"><Cloud size={21} /></span><div>
        <h2>Encrypted draft vault</h2><p>Keep a version of your fictional draft on the relay. Only your recovery code can decrypt it.</p>
      </div></div>
      {!connection ? <>
        <button type="button" className="button primary" disabled={working} onClick={() => void perform(async () => {
          if (!parseDraft(draft)) throw new Error('This tab has an unsupported draft. Check the entries before saving.');
          const keys = generateKeys();
          const version = await createVault(keys, await seal(draft, keys, 'vault', 1));
          setConnection({ keys, version });
          setShowCode(true);
          setStatus('Vault created. Save your recovery code before leaving this tab.');
        })}><KeyRound size={16} /> Create vault from this tab</button>
        <form className="detail-editor" onSubmit={event => {
          event.preventDefault();
          void perform(async () => {
            const keys = parseKeys('vault', recoveryInput);
            if (!keys) throw new Error('That recovery code has an invalid format.');
            const remote = await readRemote(keys);
            // Connecting is read-only until the user chooses the conflict resolution.
            setConnection({ keys, version: remote.version });
            setStagedRestore(remote);
            setRecoveryInput('');
            await loadShares(keys);
          });
        }}>
          <label htmlFor="recovery-input">Open a vault with its recovery code</label>
          <input id="recovery-input" type="password" spellCheck={false} autoComplete="off" value={recoveryInput} maxLength={160} onChange={event => setRecoveryInput(event.target.value)} />
          <button type="submit" className="button quiet" disabled={working || !recoveryInput.trim()}>Connect and preview latest</button>
        </form>
      </> : <>
        <p className="research-note">Relay revision <strong>{connection.version.revision}</strong> · saved {new Date(connection.version.updated).toLocaleString()}</p>
        <div className="action-row">
          <button type="button" className="button primary" disabled={working || Boolean(stagedRestore)} onClick={() => void perform(async () => {
            if (!parseDraft(draft)) throw new Error('This tab has an unsupported draft. Check the entries before saving.');
            const { keys, version } = connection;
            const envelope = await seal(draft, keys, 'vault', version.revision + 1);
            const updated = await putVault(keys, version.revision, envelope);
            setConnection({ keys, version: updated });
            setStatus('Encrypted revision saved.');
          })}>Save this tab as a new revision</button>
          <button type="button" className="button quiet" disabled={working} onClick={() => void perform(async () => {
            setStagedRestore(await readRemote(connection.keys));
          })}><RefreshCw size={16} /> Preview latest</button>
          <button type="button" className="button quiet" disabled={working} onClick={() => setShowCode(!showCode)}>{showCode ? 'Hide recovery code' : 'Show recovery code'}</button>
        </div>
        {stagedRestore && <div className="callout">
          <strong>Revision {stagedRestore.version.revision} is ready to open</strong>
          <p>{stagedRestore.draft.diary.length} diary days · {stagedRestore.draft.details.length} confirmed details. Loading will replace this tab’s draft.</p>
          <div className="action-row">
            <button type="button" className="button primary" disabled={working} onClick={() => {
              onRestore(stagedRestore.draft);
              setConnection({ ...connection, version: stagedRestore.version });
              setStagedRestore(null);
              setStatus('Vault draft loaded in this tab.');
            }}>Replace this tab’s draft</button>
            <button type="button" className="button quiet" disabled={working} onClick={() => {
              setConnection({ ...connection, version: stagedRestore.version });
              setStagedRestore(null);
              setStatus('Kept this tab’s draft. Your next save will replace the previewed revision.');
            }}>Keep this tab’s draft</button>
          </div>
        </div>}
        {showCode && <div className="detail-editor">
          <label htmlFor="recovery-code">Private recovery code</label>
          <input id="recovery-code" value={recoveryCode} readOnly spellCheck={false} autoComplete="off" />
          <p className="research-note">Store it privately. Anyone holding it can read and change the vault. There is no reset service.</p>
          <button type="button" className="button quiet" onClick={() => downloadFile(new Blob([recoveryCode + '\n'], { type: 'text/plain' }), 'dismissed-private-recovery-code.txt')}>Download recovery code</button>
        </div>}
        <div className="action-row">
          <button type="button" className="button quiet" disabled={working} onClick={() => { disconnect(); setStatus('Vault locked in this tab.'); }}>Lock vault</button>
          <button type="button" className="button quiet" disabled={working} onClick={() => setConfirmErase(!confirmErase)}>{confirmErase ? 'Cancel vault deletion' : 'Delete vault and links'}</button>
          {confirmErase && <button type="button" className="button primary" disabled={working} onClick={() => void perform(async () => {
            await eraseVault(connection.keys);
            disconnect();
            setStatus('Vault and links deleted. This tab’s draft is still open.');
          })}>Permanently delete relay copy</button>}
        </div>
      </>}
      <p className="status" role="status">{status}</p>
    </section>
    {connection && <section className="card partner-card">
      <div className="card-heading"><span className="section-icon"><Link2 size={20} /></span><div>
        <h2>Clinician links</h2><p>Share only the current visit brief. Each link opens a frozen, read-only copy.</p>
      </div></div>
      <details className="history-group">
        <summary>Review the exact content to share</summary>
        {preview.sections.map(section => <div className="paper-section" key={section.heading}>
          <h4>{section.heading}</h4>{section.lines.map((line, index) => <p key={index}>{line}</p>)}
        </div>)}
      </details>
      <div className="action-row">
        <label className="mode-control">Expires in <select value={hours} onChange={event => setHours(Number(event.target.value))}>
          <option value={1}>1 hour</option><option value={24}>24 hours</option><option value={72}>3 days</option>
        </select></label>
        <button type="button" className="button primary" disabled={working || !preview.ready} onClick={() => void perform(async () => {
          const sharing = generateKeys();
          const snapshot = snapshotFromBrief(preview);
          const envelope = await seal(snapshot, sharing, 'share', 1);
          const share = await createShare(connection.keys, sharing, Date.now() + hours * 3600_000, envelope);
          setShares(current => [share, ...current]);
          const url = new URL('./', location.href);
          url.hash = formatKeys('share', sharing);
          setNewShare({ id: share.id, url: url.href });
          setStatus('Secure link created.');
        })}><LockKeyhole size={16} /> Create read-only link</button>
      </div>
      <p className="research-note">Send the link only to the intended recipient. Anyone with it can open the brief until it expires or is revoked. A recipient can keep a copy they’ve opened.</p>
      {newShare && <div className="detail-editor">
        <label htmlFor="clinician-link">New clinician link</label>
        <input id="clinician-link" readOnly value={newShare.url} onFocus={event => event.target.select()} />
        <div className="action-row">
          <button type="button" className="button quiet" onClick={async () => {
            try { await navigator.clipboard.writeText(newShare.url); setStatus('Clinician link copied.'); }
            catch { setStatus('Copy the link from the field above.'); }
          }}>Copy link</button>
          <a href={newShare.url} className="button quiet" target="_blank" rel="noopener noreferrer">Open recipient view</a>
        </div>
      </div>}
      <ul className="timeline">
        {shares.map(share => <li key={share.id}><div className="timeline-main"><strong>Link {share.id.slice(0, 7)}</strong>
          <p>Expires {new Date(share.expires).toLocaleString()} · {share.reads} {share.reads === 1 ? 'retrieval' : 'retrievals'}</p>
        </div><button type="button" className="button quiet" disabled={working} onClick={() => void perform(async () => {
          await revokeShare(connection.keys, share.id);
          setShares(current => current.filter(item => item.id !== share.id));
          if (newShare?.id === share.id) setNewShare(null);
          setStatus('Link revoked.');
        })}>Revoke</button></li>)}
      </ul>
      <button className="button quiet" type="button" disabled={working} onClick={() => void perform(async () => {
        await loadShares(connection.keys);
      })}>Refresh link status</button>
    </section>}
  </div>;
}
