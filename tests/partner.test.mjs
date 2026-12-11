import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import test from 'node:test';
import { createRelay } from '../server/relay.mjs';
import { generateKeys, formatKeys, parseKeys, seal, unseal } from '../src/partner/crypto.ts';
import { readInstrument, retainVisible, visibleItems } from '../src/partner/instrument.ts';
import { schedule } from '../src/partner/reviewCases.mjs';

async function request(relay, method, url, token, data, extra = {}) {
  const payload = data === undefined ? null : Buffer.from(JSON.stringify(data));
  const req = Object.assign(Readable.from(payload ? [payload] : []), { method, url, headers: {
    host: 'localhost:4174', ...(token ? { authorization: 'Bearer ' + token } : {}),
    ...(payload ? { 'content-type': 'application/json', 'content-length': String(payload.length) } : {}), ...extra,
  }, socket: { remoteAddress: 'local-test' } });
  const response = {};
  await relay.handle(req, {
    writeHead(status, headers) { Object.assign(response, { status, headers }); },
    end(body) { response.body = JSON.parse(body); },
  });
  return response;
}

test('envelopes authenticate scope, identifier and revision', async () => {
  const keys = generateKeys();
  const value = { note: 'fictional' };
  assert.deepEqual(parseKeys('vault', formatKeys('vault', keys)), keys);
  assert.equal(parseKeys('share', formatKeys('vault', keys)), null);
  const cipher = await seal(value, keys, 'vault', 2);
  const repeat = await seal(value, keys, 'vault', 2);
  assert.notEqual(cipher.iv, repeat.iv);
  assert.equal(JSON.stringify(cipher).includes('fictional'), false);
  assert.deepEqual(await unseal(cipher, keys, 'vault', 2), value);
  await assert.rejects(unseal(cipher, keys, 'vault', 1));
  await assert.rejects(unseal(cipher, keys, 'share', 2));
  await assert.rejects(unseal(cipher, { ...keys, id: generateKeys().id }, 'vault', 2));
});

test('vault survives restart, conflict is explicit, and shares are scoped, expiring and revocable', async context => {
  const directory = mkdtempSync(join(tmpdir(), 'dismissed-test-'));
  const databasePath = join(directory, 'relay.sqlite');
  let time = 1000;
  let relay = createRelay({ databasePath, now: () => time });
  context.after(() => { relay.close(); rmSync(directory, { recursive: true, force: true }); });
  const owner = generateKeys();
  const other = generateKeys();
  const vault = '/api/vaults/' + owner.id;
  const requestOwner = (method, url, data) => request(relay, method, url, owner.token, data);
  const privateDraft = { note: 'private-fictional-sentinel' };
  const v1 = await seal(privateDraft, owner, 'vault', 1);
  assert.equal((await requestOwner('POST', '/api/vaults', { id: owner.id, envelope: v1 })).status, 201);
  relay.close();
  relay = createRelay({ databasePath, now: () => time });
  assert.equal((await request(relay, 'GET', vault, other.token)).status, 404);
  const saved = await requestOwner('GET', vault);
  assert.equal(saved.headers['Cache-Control'], 'no-store');
  assert.deepEqual(await unseal(saved.body.envelope, owner, 'vault', 1), privateDraft);

  const v2 = await seal({ note: 'different fictional draft' }, owner, 'vault', 2);
  const writes = await Promise.all([
    requestOwner('PUT', vault, { revision: 1, envelope: v2 }),
    requestOwner('PUT', vault, { revision: 1, envelope: v2 }),
  ]);
  assert.deepEqual(writes.map(result => result.status).sort(), [200, 409]);

  const invite = generateKeys();
  const share = '/api/shares/' + invite.id;
  const sealShare = async (keys, expires) => requestOwner('POST', vault + '/shares', {
    id: keys.id, token: keys.token, expires, envelope: await seal({ sections: ['brief only'] }, keys, 'share', 1),
  });
  assert.equal((await sealShare(invite, 1200)).status, 201);
  assert.equal((await request(relay, 'GET', vault, invite.token)).status, 404);
  assert.equal((await requestOwner('GET', share)).status, 404);
  assert.equal((await request(relay, 'DELETE', share, invite.token)).status, 404);
  const opened = await request(relay, 'GET', share, invite.token);
  assert.deepEqual(await unseal(opened.body.envelope, invite, 'share', 1), { sections: ['brief only'] });
  assert.equal((await requestOwner('GET', vault + '/shares')).body.links[0].reads, 1);

  time = 1200;
  assert.equal((await request(relay, 'GET', share, invite.token)).status, 404);
  const revocable = generateKeys();
  assert.equal((await sealShare(revocable, 2000)).status, 201);
  await requestOwner('DELETE', vault + '/shares/' + revocable.id);
  assert.equal((await request(relay, 'GET', '/api/shares/' + revocable.id, revocable.token)).status, 404);
  const cascade = generateKeys();
  await sealShare(cascade, 2000);
  await requestOwner('DELETE', vault);
  assert.equal((await request(relay, 'GET', '/api/shares/' + cascade.id, cascade.token)).status, 404);
});

test('relay rejects other origins, malformed tokens, and plaintext envelopes', async context => {
  const relay = createRelay({ databasePath: ':memory:' });
  context.after(relay.close);
  const owner = generateKeys();
  assert.equal((await request(relay, 'GET', '/api/status', undefined, undefined, { origin: 'https://unrelated.example' })).status, 403);
  assert.equal((await request(relay, 'POST', '/api/vaults', 'wrong', { id: owner.id })).status, 401);
  assert.equal((await request(relay, 'POST', '/api/vaults', owner.token, { id: owner.id, envelope: { note: 'raw' } })).status, 400);
});

test('questionnaire rendering preserves order and removes skipped answers', () => {
  const instrument = readInstrument({
    schema: 'dismissed-instrument-1', instrument: 'example', version: '1', language: 'en',
    rightsReference: 'Original fictional fixture', sourceUrl: 'https://example.com', title: 'Example',
    sections: [{ title: 'Questions', items: [
      { id: 'first', kind: 'single', prompt: 'Exact  wording', choices: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }] },
      { id: 'followup', kind: 'text', prompt: 'Optional detail', when: { item: 'first', option: 'yes' } },
    ] }],
  });
  assert.equal(instrument.sections[0].items[0].prompt, 'Exact  wording');
  assert.deepEqual([...visibleItems(instrument, { first: 'yes' })], ['first', 'followup']);
  assert.deepEqual(retainVisible(instrument, { first: 'no', followup: 'Old answer' }), { first: 'no' });
  const inconsistent = structuredClone(instrument);
  inconsistent.sections[0].items.reverse();
  assert.throws(() => readInstrument(inconsistent), /earlier/);
});

test('vignette schedule is paired and counterbalanced', () => {
  const first = schedule('STAFF-A');
  const second = schedule('STAFF-B');
  assert.equal(first.length, 12);
  for (const item of first) assert.equal(first.filter(row => row.fixture.id === item.fixture.id).length, 2);
  first.forEach((item, i) => assert.notEqual(item.format, second[i].format));
});
