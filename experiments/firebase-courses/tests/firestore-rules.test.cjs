'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { createMediatorServer } = require('../enrollment-mediator.cjs');
const BASE = 'http://127.0.0.1:8080/v1/projects/demo-may-casting-desk/databases/(default)/documents';
const uid = () => randomUUID().replaceAll('-', '');
const encValue = v => v === null ? { nullValue: null } : typeof v === 'boolean' ? { booleanValue: v } : { stringValue: String(v) };
const encode = data => ({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, encValue(v)])) });
function token(user, claims = {}) {
  const payload = { iss: 'https://securetoken.google.com/demo-may-casting-desk', aud: 'demo-may-casting-desk', auth_time: 0, user_id: user, sub: user, iat: 0, exp: 4102444800, firebase: { sign_in_provider: 'custom' }, ...claims };
  return `e30.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.sig`;
}
async function call(method, path, data, bearer, query = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const response = await fetch(`${BASE}${path}${query}`, { method, headers, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
  return { status: response.status, body: await response.text() };
}
const adult = (overrides = {}) => ({ full_name: 'Pessoa Fictícia', birth_date: '1995-04-12', email: 'sintetico@example.invalid', phone: '+55 11 99999-0000', course_track: 'adults', guardian_name: null, guardian_phone: null, guardian_relation: null, guardian_consent: false, data_consent: true, availability: null, status: 'pendente', created_at: '2026-12-04T15:00:00.000Z', updated_at: '2026-12-04T15:00:00.000Z', ...overrides });
const kid = (overrides = {}) => adult({ full_name: 'Jovem Fictícia', birth_date: '2012-08-20', email: 'jovem@example.invalid', course_track: 'kids_teens', guardian_name: 'Responsável Fictício', guardian_phone: '+55 11 97777-0000', guardian_relation: 'responsável legal', guardian_consent: true, ...overrides });
async function seed(data) {
  // Rules Emulator-only privileged fixture; not a valid user token or app path.
  return call('POST', '/course_enrollments', encode(data), 'owner');
}
const doc = id => `/course_enrollments/${encodeURIComponent(id)}`;
const staffUid = 'staff-ficticio';
const staff = token(staffUid, { course_staff: true, staff_uid: staffUid });

test('direct create is denied for valid, invalid, anonymous, ordinary and staff requests', async () => {
  const minorAdult = adult({ birth_date: '2010-01-01' });
  const invalidDate = adult({ birth_date: '2024-02-30' });
  const olderYouth = kid({ birth_date: '2000-01-01' });
  const badGuardian = kid({ guardian_consent: false });
  const missingGuardian = kid(); delete missingGuardian.guardian_consent;
  const missingConsent = adult({ data_consent: false });
  const forged = adult({ status: 'matriculado', staff_notes: 'forjado', guardian_consent: true });
  for (const data of [adult(), kid(), minorAdult, invalidDate, olderYouth, badGuardian, missingGuardian, missingConsent, forged]) {
    assert.equal((await call('POST', '/course_enrollments', encode(data))).status, 403);
    assert.equal((await call('POST', '/course_enrollments', encode(data), token('user-ficticio'))).status, 403);
    assert.equal((await call('POST', '/course_enrollments', encode(data), staff)).status, 403);
  }
});

test('reads and lists require staff claim bound to authenticated UID; unauthenticated operations fail', async () => {
  const saved = await seed(adult()); assert.equal(saved.status, 200);
  const id = JSON.parse(saved.body).name.split('/').pop();
  assert.equal((await call('GET', doc(id))).status, 403);
  assert.equal((await call('GET', '/course_enrollments')).status, 403);
  assert.equal((await call('GET', doc(id), undefined, token('ordinary'))).status, 403);
  assert.equal((await call('GET', doc(id), undefined, token('other', { course_staff: true, staff_uid: staffUid }))).status, 403);
  assert.equal((await call('GET', doc(id), undefined, staff)).status, 200);
  assert.equal((await call('GET', '/course_enrollments', undefined, staff)).status, 200);
});

test('loopback mediator writes only validated submissions to the Firestore Emulator', async () => {
  const server = createMediatorServer({
    env: { RUN_DEMO_MEDIATOR: '1', GCLOUD_PROJECT: 'demo-may-casting-desk', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' },
    now: () => new Date('2026-12-04T15:00:00.000Z'),
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const accepted = await fetch(`${base}/enroll`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ full_name: 'Pessoa Fictícia', birth_date: '1995-04-12', email: 'sintetico@example.invalid', phone: '+55 11 99999-0000', course_track: 'adults', data_consent: true }) });
    assert.equal(accepted.status, 201);
    const id = (await accepted.json()).id;
    const saved = await call('GET', doc(id), undefined, staff);
    assert.equal(saved.status, 200);
    const fields = JSON.parse(saved.body).fields;
    assert.equal(fields.course_track.stringValue, 'adults');
    assert.equal(fields.status.stringValue, 'pendente');
    assert.equal(fields.data_consent.booleanValue, true);
    assert.equal(fields.created_at.stringValue, '2026-12-04T15:00:00.000Z');
    const rejected = await fetch(`${base}/enroll`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ full_name: 'Jovem Fictícia', birth_date: '2010-01-01', email: 'jovem@example.invalid', phone: '+55 11 98888-0000', course_track: 'adults', data_consent: true }) });
    assert.equal(rejected.status, 400);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test('staff update is constrained; no staff or anonymous updates and all deletes fail', async () => {
  const saved = await seed(adult()); assert.equal(saved.status, 200);
  const id = JSON.parse(saved.body).name.split('/').pop();
  const patch = (fields, bearer = staff, mask = 'status&updateMask.fieldPaths=updated_at') => call('PATCH', doc(id), { fields: encode(fields).fields }, bearer, `?updateMask.fieldPaths=${mask}`);
  assert.equal((await patch({ status: 'contatado', updated_at: '2026-12-04T16:00:00.000Z' })).status, 200);
  assert.equal((await patch({ status: 'admin', updated_at: '2026-12-04T17:00:00.000Z' })).status, 403);
  assert.equal((await patch({ status: 'matriculado', updated_at: 'invalid' })).status, 403);
  assert.equal((await patch({ status: 'contatado', updated_at: '2026-12-04T17:00:00.000Z' }, null)).status, 403);
  assert.equal((await call('DELETE', doc(id), undefined, undefined)).status, 403);
  assert.equal((await call('DELETE', doc(id), undefined, staff)).status, 403);
});
