import type { Envelope, Keys } from './crypto';

export class RelayFailure extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

export type VaultVersion = { revision: number; updated: number };
type EncryptedVault = VaultVersion & { envelope: Envelope };
export type ShareRow = { id: string; expires: number; created: number; reads: number };

async function fetchApi<T>(path: string, method = 'GET', token?: string, data?: object): Promise<T> {
  const headers = new Headers();
  if (token) headers.set('Authorization', 'Bearer ' + token);
  if (data) headers.set('Content-Type', 'application/json');
  let response;
  try {
    response = await fetch('/api/' + path, {
      method, headers, body: data ? JSON.stringify(data) : undefined, cache: 'no-store',
      credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    });
  } catch { throw new RelayFailure(0, 'The encrypted relay could not be reached.'); }
  if (!response.headers.get('Content-Type')?.startsWith('application/json')) {
    throw new RelayFailure(response.status, 'This preview has no encrypted relay. Open the server-backed app.');
  }
  const result = await response.json();
  if (!response.ok) throw new RelayFailure(response.status, result.error ?? 'The relay request failed.');
  return result as T;
}

const path = (owner: Keys) => 'vaults/' + owner.id;
export const createVault = (owner: Keys, envelope: Envelope) => fetchApi<VaultVersion>('vaults', 'POST', owner.token, { id: owner.id, envelope });
export const getVault = (owner: Keys) => fetchApi<EncryptedVault>(path(owner), 'GET', owner.token);
export const putVault = (owner: Keys, revision: number, envelope: Envelope) => fetchApi<VaultVersion>(path(owner), 'PUT', owner.token, { revision, envelope });
export const eraseVault = (owner: Keys) => fetchApi(path(owner), 'DELETE', owner.token);
export const listShares = (owner: Keys) => fetchApi<{ links: ShareRow[] }>(path(owner) + '/shares', 'GET', owner.token);
export const createShare = (owner: Keys, sharing: Keys, expires: number, envelope: Envelope) =>
  fetchApi<ShareRow>(path(owner) + '/shares', 'POST', owner.token, { id: sharing.id, token: sharing.token, expires, envelope });
export const revokeShare = (owner: Keys, id: string) => fetchApi(path(owner) + '/shares/' + id, 'DELETE', owner.token);
export const openShare = (sharing: Keys) => fetchApi<{ expires: number; envelope: Envelope }>('shares/' + sharing.id, 'GET', sharing.token);
