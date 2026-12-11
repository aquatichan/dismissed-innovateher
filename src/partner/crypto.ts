export type Envelope = { v: 1; iv: string; data: string };
export type Keys = { id: string; token: string; secret: string };
export type Scope = 'vault' | 'share';

function encode(bytes: Uint8Array) {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function decode(value: string) {
  return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0));
}

export function generateKeys(): Keys {
  const random = (size: number) => encode(crypto.getRandomValues(new Uint8Array(size)));
  return { id: random(16), token: random(32), secret: random(32) };
}

export function formatKeys(scope: Scope, keys: Keys) {
  return 'dismissed-' + scope + '-1.' + [keys.id, keys.token, keys.secret].join('.');
}

export function parseKeys(scope: Scope, input: string): Keys | null {
  const [version, id, token, secret, extra] = input.trim().split('.');
  if (extra !== undefined || version !== 'dismissed-' + scope + '-1' || !/^[\w-]{22}$/.test(id ?? '')
      || !/^[\w-]{43}$/.test(token ?? '') || !/^[\w-]{43}$/.test(secret ?? '')) return null;
  return { id, token, secret };
}

const text = new TextEncoder();

async function keyFor(keys: Keys, usage: KeyUsage) {
  return crypto.subtle.importKey('raw', decode(keys.secret), { name: 'AES-GCM' }, false, [usage]);
}

function boundData(scope: Scope, id: string, revision: number) {
  return text.encode(JSON.stringify(['dismissed', 1, scope, id, revision]));
}

export async function seal(value: unknown, keys: Keys, scope: Scope, revision: number): Promise<Envelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = text.encode(JSON.stringify(value));
  if (data.length > 500_000) throw new Error('This draft is too large to sync.');
  const encrypted = await crypto.subtle.encrypt({
    name: 'AES-GCM', iv, additionalData: boundData(scope, keys.id, revision), tagLength: 128,
  }, await keyFor(keys, 'encrypt'), data);
  return { v: 1, iv: encode(iv), data: encode(new Uint8Array(encrypted)) };
}

export async function unseal(envelope: Envelope, keys: Keys, scope: Scope, revision: number): Promise<unknown> {
  if (envelope.v !== 1) throw new Error('Unsupported encrypted record.');
  try {
    const plaintext = await crypto.subtle.decrypt({
      name: 'AES-GCM', iv: decode(envelope.iv), additionalData: boundData(scope, keys.id, revision), tagLength: 128,
    }, await keyFor(keys, 'decrypt'), decode(envelope.data));
    return JSON.parse(new TextDecoder().decode(plaintext));
  } catch {
    throw new Error('Could not unlock this record with the supplied code.');
  }
}
