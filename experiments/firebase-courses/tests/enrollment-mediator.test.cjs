'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createMediatorServer, InMemoryRateLimiter, assertDemoEnvironment, HOST, COLLECTION_URL } = require('../enrollment-mediator.cjs');

const env = { RUN_DEMO_MEDIATOR: '1', GCLOUD_PROJECT: 'demo-may-casting-desk', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' };
const fixedNow = () => new Date('2026-12-04T15:00:00.000Z');
const adult = overrides => ({
  full_name: 'Pessoa Fictícia', birth_date: '1995-04-12', email: 'sintetico@example.invalid',
  phone: '+55 11 99999-0000', course_track: 'adults', data_consent: true, ...overrides,
});
const young = overrides => ({
  full_name: 'Jovem Fictícia', birth_date: '2012-08-20', email: 'jovem@example.invalid',
  phone: '+55 11 98888-0000', course_track: 'kids_teens', guardian_name: 'Responsável Fictício',
  guardian_phone: '+55 11 97777-0000', guardian_relation: 'responsável legal',
  guardian_consent: true, data_consent: true, ...overrides,
});

async function withServer(options, fn) {
  const server = createMediatorServer({ env, now: fixedNow, ...options });
  await new Promise(resolve => server.listen(0, HOST, resolve));
  const address = server.address();
  try { await fn(`http://${HOST}:${address.port}`); }
  finally { await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}
const createdResponse = id => ({ ok: true, status: 200, json: async () => ({ name: `${COLLECTION_URL}/${id}` }) });

test('startup fails closed outside the exact demo environment or with credential env vars', () => {
  for (const bad of [
    {}, { ...env, GCLOUD_PROJECT: 'real-project' }, { ...env, FIRESTORE_EMULATOR_HOST: 'example.invalid:8080' },
    { ...env, GOOGLE_APPLICATION_CREDENTIALS: '/tmp/fake-key.json' }, { ...env, RUN_DEMO_MEDIATOR: '0' },
  ]) assert.throws(() => assertDemoEnvironment(bad));
  assert.equal(assertDemoEnvironment(env), undefined);
  assert.equal(HOST, '127.0.0.1');
});

test('server validates real dates, age bands, consent and rejects forged/system fields before writing', async () => {
  let writes = 0;
  await withServer({ limiter: new InMemoryRateLimiter({ limit: 100, windowMs: 60_000 }), fetchImpl: async () => { writes += 1; return createdResponse('synth'); } }, async base => {
    for (const input of [
      adult({ birth_date: '2024-02-30' }), adult({ birth_date: '31/01/1995' }),
      adult({ birth_date: '2010-01-01' }), young({ birth_date: '2021-12-05' }),
      young({ birth_date: '2000-01-01' }), young({ guardian_consent: false }),
      young({ guardian_name: null }), young({ data_consent: false }),
      adult({ status: 'matriculado' }), adult({ created_at: '2026-12-04T15:00:00.000Z' }),
    ]) {
      const response = await fetch(`${base}/enroll`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
      assert.equal(response.status, 400, JSON.stringify(input));
    }
    assert.equal(writes, 0);
  });
});

test('mediator only accepts valid adult/youth records and writes to fixed emulator with internal owner token', async () => {
  const calls = [];
  await withServer({ fetchImpl: async (url, options) => { calls.push({ url, options }); return createdResponse(`synthetic-${calls.length}`); } }, async base => {
    for (const input of [adult(), young()]) {
      const response = await fetch(`${base}/enroll`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) });
      assert.equal(response.status, 201);
      assert.match((await response.json()).id, /^synthetic-/);
    }
    assert.equal(calls.length, 2);
    for (const call of calls) {
      assert.equal(call.url, COLLECTION_URL);
      assert.equal(call.options.redirect, 'error');
      assert.equal(call.options.headers.Authorization, 'Bearer owner');
      const fields = JSON.parse(call.options.body).fields;
      assert.equal(fields.status.stringValue, 'pendente');
      assert.equal(fields.data_consent.booleanValue, true);
      assert.equal(fields.created_at.stringValue, '2026-12-04T15:00:00.000Z');
    }
    assert.equal(JSON.parse(calls[1].options.body).fields.guardian_consent.booleanValue, true);
  });
});

test('authorization errors fail closed and do not return a success ID', async () => {
  await withServer({ fetchImpl: async () => ({ ok: false, status: 403 }) }, async base => {
    const response = await fetch(`${base}/enroll`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(adult()) });
    assert.equal(response.status, 502);
    assert.equal((await response.json()).error, 'O emulador recusou a inscrição.');
  });
  await withServer({ fetchImpl: async () => { throw new Error('network down'); } }, async base => {
    const response = await fetch(`${base}/enroll`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(adult()) });
    assert.equal(response.status, 503);
  });
});

test('fixed-window in-memory limiter is atomic under concurrent calls and resets at window boundary', async () => {
  const limiter = new InMemoryRateLimiter({ limit: 3, windowMs: 100, maxKeys: 2 });
  const concurrent = await Promise.all(Array.from({ length: 30 }, () => Promise.resolve(limiter.consume('loopback', 10))));
  assert.equal(concurrent.filter(Boolean).length, 3);
  assert.equal(limiter.consume('loopback', 109), false);
  assert.equal(limiter.consume('loopback', 110), true);
  assert.equal(limiter.consume('', 111), false);
});

test('HTTP limiter ignores forged forwarded addresses and limits one process per peer', async () => {
  let writes = 0;
  await withServer({ limiter: new InMemoryRateLimiter({ limit: 1, windowMs: 60_000 }), fetchImpl: async () => { writes += 1; return createdResponse('only-one'); } }, async base => {
    const post = () => fetch(`${base}/enroll`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.77' }, body: JSON.stringify(adult()) });
    assert.equal((await post()).status, 201);
    assert.equal((await post()).status, 429);
    assert.equal(writes, 1);
  });
});

test('request size, content type, and path are constrained', async () => {
  await withServer({ fetchImpl: async () => createdResponse('never') }, async base => {
    assert.equal((await fetch(`${base}/elsewhere`, { method: 'POST' })).status, 404);
    assert.equal((await fetch(`${base}/enroll`, { method: 'POST', body: '{}' })).status, 415);
    assert.equal((await fetch(`${base}/enroll`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'x'.repeat(17000) })).status, 413);
  });
});
