import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const idPattern = /^[A-Za-z0-9_-]{22}$/;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const ciphertextPattern = /^[A-Za-z0-9_-]+$/;
const maxBody = 768 * 1024;
const maxShareLifetime = 7 * 24 * 60 * 60 * 1000;

class RelayError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function reply(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  });
  res.end(JSON.stringify(body));
}

function requireToken(value) {
  if (typeof value !== 'string' || !tokenPattern.test(value)) throw new RelayError(400, 'Invalid token.');
  return value;
}

function requireId(value) {
  if (typeof value !== 'string' || !idPattern.test(value)) throw new RelayError(400, 'Invalid identifier.');
  return value;
}

function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

function credential(req) {
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization ?? '');
  if (!match) throw new RelayError(401, 'Access key required.');
  return digest(match[1]);
}

function packet(value) {
  if (!value || value.v !== 1 || typeof value.iv !== 'string' || !/^[A-Za-z0-9_-]{16}$/.test(value.iv)
      || typeof value.data !== 'string' || value.data.length < 22 || value.data.length > 700_000 || !ciphertextPattern.test(value.data)
      || value.data.length % 4 === 1) throw new RelayError(400, 'Invalid encrypted envelope.');
  return JSON.stringify({ v: 1, iv: value.iv, data: value.data });
}

async function body(req) {
  if ((req.headers['content-type'] ?? '').split(';')[0] !== 'application/json') throw new RelayError(415, 'Expected JSON.');
  if (Number(req.headers['content-length'] ?? 0) > maxBody) {
    req.resume();
    throw new RelayError(413, 'Request too large.');
  }
  let size = 0;
  const chunks = [];
  let oversized = false;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBody) oversized = true;
    else chunks.push(chunk);
  }
  if (oversized) throw new RelayError(413, 'Request too large.');
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch { throw new RelayError(400, 'Invalid JSON.'); }
}

function assertSameOrigin(req, allowedOrigin) {
  if (req.headers['sec-fetch-site'] === 'cross-site') throw new RelayError(403, 'Origin rejected.');
  const origin = req.headers.origin;
  if (origin && (allowedOrigin ? origin !== allowedOrigin : !/^https?:\/\/[^/]+$/.test(origin) || new URL(origin).host !== req.headers.host)) {
    throw new RelayError(403, 'Origin rejected.');
  }
}

export function createRelay({ databasePath, allowedOrigin, now = Date.now, createLimit = 100 } = {}) {
  if (!databasePath) throw new Error('A relay database path is required.');
  if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(databasePath);
  if (databasePath !== ':memory:') chmodSync(databasePath, 0o600);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS vaults (
      id TEXT PRIMARY KEY, auth TEXT NOT NULL, envelope TEXT NOT NULL, revision INTEGER NOT NULL, updated INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS links (
      id TEXT PRIMARY KEY, vault TEXT NOT NULL REFERENCES vaults(id) ON DELETE CASCADE,
      auth TEXT NOT NULL, envelope TEXT NOT NULL, expires INTEGER NOT NULL, created INTEGER NOT NULL, reads INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS links_by_vault ON links(vault);
  `);
  const q = sql => db.prepare(sql);
  const vaultForOwner = q('SELECT envelope, revision, updated FROM vaults WHERE id = ? AND auth = ?');
  const addVault = q('INSERT OR IGNORE INTO vaults VALUES (?, ?, ?, 1, ?)');
  const updateVault = q('UPDATE vaults SET envelope = ?, revision = revision + 1, updated = ? WHERE id = ? AND auth = ? AND revision = ? RETURNING revision, updated');
  const deleteVault = q('DELETE FROM vaults WHERE id = ? AND auth = ?');
  const addLink = q('INSERT OR IGNORE INTO links (id, vault, auth, envelope, expires, created) VALUES (?, ?, ?, ?, ?, ?)');
  const listLinks = q('SELECT id, expires, created, reads FROM links WHERE vault = ? ORDER BY created DESC');
  const readLink = q('UPDATE links SET reads = reads + 1 WHERE id = ? AND auth = ? AND expires > ? RETURNING envelope, expires');
  const removeLink = q('DELETE FROM links WHERE id = ? AND vault = ?');
  const expireLinks = q('DELETE FROM links WHERE expires <= ?');
  const countLinks = q('SELECT count(*) AS count FROM links WHERE vault = ?');
  const limitWindow = new Map();
  let lastCleanup = -Infinity;

  function checkCreate(req, time) {
    const ip = req.socket.remoteAddress ?? 'local';
    for (const [key, entry] of limitWindow) if (entry.until <= time) limitWindow.delete(key);
    let counter = limitWindow.get(ip);
    if (!counter) {
      if (limitWindow.size >= 10000) throw new RelayError(429, 'Relay is busy. Try again later.');
      counter = { until: time + 3600000, count: 0 };
      limitWindow.set(ip, counter);
    }
    if (++counter.count > createLimit) throw new RelayError(429, 'Too many new vaults. Try again later.');
  }

  async function handle(req, res) {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (!path.startsWith('/api/')) return false;
    try {
      assertSameOrigin(req, allowedOrigin);
      const time = now();
      if (time - lastCleanup >= 60000) { expireLinks.run(time); lastCleanup = time; }
      if (path === '/api/status' && req.method === 'GET') {
        reply(res, 200, { relay: 1 }); return true;
      }
      if (path === '/api/vaults' && req.method === 'POST') {
        checkCreate(req, time);
        const input = await body(req);
        const id = requireId(input.id);
        const auth = credential(req);
        const stored = addVault.run(id, auth, packet(input.envelope), time);
        if (!stored.changes) throw new RelayError(409, 'Vault already exists.');
        reply(res, 201, { revision: 1, updated: time }); return true;
      }
      const vaultRoute = /^\/api\/vaults\/([A-Za-z0-9_-]{22})(?:\/shares(?:\/([A-Za-z0-9_-]{22}))?)?$/.exec(path);
      if (vaultRoute) {
        const [, id, shareId] = vaultRoute;
        const auth = credential(req);
        const current = vaultForOwner.get(id, auth);
        if (!current) throw new RelayError(404, 'Vault unavailable.');
        const isShares = path.includes('/shares');
        if (!isShares && req.method === 'GET') {
          reply(res, 200, { ...current, envelope: JSON.parse(current.envelope) }); return true;
        }
        if (!isShares && req.method === 'PUT') {
          const input = await body(req);
          if (!Number.isSafeInteger(input.revision) || input.revision < 1) throw new RelayError(400, 'Invalid revision.');
          const updated = updateVault.get(packet(input.envelope), time, id, auth, input.revision);
          if (!updated) throw new RelayError(409, 'The vault changed. Download the latest revision before saving.');
          reply(res, 200, updated); return true;
        }
        if (!isShares && req.method === 'DELETE') {
          deleteVault.run(id, auth); reply(res, 200, { deleted: true }); return true;
        }
        if (isShares && !shareId && req.method === 'GET') {
          const links = listLinks.all(id).filter(link => link.expires > time);
          reply(res, 200, { links }); return true;
        }
        if (isShares && !shareId && req.method === 'POST') {
          const input = await body(req);
          const newId = requireId(input.id);
          const linkAuth = digest(requireToken(input.token));
          const expires = input.expires;
          if (!Number.isSafeInteger(expires) || expires <= time || expires > time + maxShareLifetime) throw new RelayError(400, 'Invalid expiry.');
          if (!vaultForOwner.get(id, auth)) throw new RelayError(404, 'Vault unavailable.');
          expireLinks.run(time);
          if (countLinks.get(id).count >= 20) throw new RelayError(409, 'Revoke a link before creating another.');
          const stored = addLink.run(newId, id, linkAuth, packet(input.envelope), expires, time);
          if (!stored.changes) throw new RelayError(409, 'Share already exists.');
          reply(res, 201, { id: newId, expires, created: time, reads: 0 }); return true;
        }
        if (isShares && shareId && req.method === 'DELETE') {
          removeLink.run(shareId, id); reply(res, 200, { revoked: true }); return true;
        }
      }
      const share = /^\/api\/shares\/([A-Za-z0-9_-]{22})$/.exec(path);
      if (share && req.method === 'GET') {
        const record = readLink.get(share[1], credential(req), time);
        if (!record) throw new RelayError(404, 'Link unavailable, expired, or revoked.');
        reply(res, 200, { expires: record.expires, envelope: JSON.parse(record.envelope) }); return true;
      }
      throw new RelayError(404, 'Not found.');
    } catch (error) {
      if (error instanceof RelayError) reply(res, error.status, { error: error.message });
      else {
        console.error('Relay request failed:', error instanceof Error ? error.name : 'unknown error');
        reply(res, 500, { error: 'Relay unavailable.' });
      }
      return true;
    }
  }

  return { handle, close: () => db.close() };
}
