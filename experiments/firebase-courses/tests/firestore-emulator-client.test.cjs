'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  FirestoreCoursesEmulator,
  PROJECT_ID,
  validateEmulatorUrl,
  validateEnrollment,
} = require('../firestore-emulator-client.cjs');

const fixedNow = () => new Date('2026-12-04T15:00:00.000Z');
const adultEnrollment = (overrides = {}) => ({
  full_name: 'Pessoa de Teste',
  birth_date: '1995-04-12',
  email: 'sintetico@example.invalid',
  phone: '+55 11 99999-0000',
  course_track: 'adults',
  data_consent: true,
  ...overrides,
});
const kidEnrollment = (overrides = {}) => ({
  full_name: 'Pessoa Jovem',
  birth_date: '2012-08-20',
  email: 'responsavel@example.invalid',
  phone: '+55 11 98888-0000',
  course_track: 'kids_teens',
  guardian_name: 'Responsável Fictício',
  guardian_phone: '+55 11 97777-0000',
  guardian_relation: 'responsável legal',
  guardian_consent: true,
  data_consent: true,
  ...overrides,
});

function fakeResponse(body, status = 200) {
  return new Response(body == null ? '' : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('fixa projeto demo e só aceita loopback HTTP explícito', () => {
  assert.equal(PROJECT_ID, 'demo-may-casting-desk');
  assert.match(validateEmulatorUrl('http://127.0.0.1:8080'), /projects\/demo-may-casting-desk\/databases\/\(default\)\/documents$/);
  assert.match(validateEmulatorUrl('http://[::1]:8080'), /projects\/demo-may-casting-desk/);
  for (const host of [
    'https://127.0.0.1:8080',
    'http://localhost:8080',
    'http://127.0.0.2:8080',
    'http://8.8.8.8:8080',
    'http://example.invalid:8080',
    'http://user:pass@127.0.0.1:8080',
    'http://127.0.0.1:8080/path',
  ]) assert.throws(() => validateEmulatorUrl(host), /Somente o Firestore Emulator/);
  assert.throws(() => new FirestoreCoursesEmulator({ credentials: { private_key: 'fake' } }), /Opção não permitida/);
  assert.throws(() => new FirestoreCoursesEmulator({ emulatorUrl: 'http://example.invalid:8080' }), /Somente o Firestore Emulator/);
});

test('valida modalidades, faixa etária e consentimentos', () => {
  assert.equal(validateEnrollment(adultEnrollment(), fixedNow).course_track, 'adults');
  assert.equal(validateEnrollment(kidEnrollment(), fixedNow).course_track, 'kids_teens');
  assert.throws(() => validateEnrollment(adultEnrollment({ birth_date: '2010-01-01' }), fixedNow), /idade mínima/);
  assert.throws(() => validateEnrollment(kidEnrollment({ birth_date: '2021-12-05' }), fixedNow), /5 a 17/);
  assert.throws(() => validateEnrollment(kidEnrollment({ guardian_consent: false }), fixedNow), /guardian_consent/);
  assert.throws(() => validateEnrollment(kidEnrollment({ guardian_name: '' }), fixedNow), /guardian_name/);
  assert.throws(() => validateEnrollment(adultEnrollment({ data_consent: false }), fixedNow), /data_consent/);
  assert.throws(() => validateEnrollment(adultEnrollment({ data_consent: undefined }), fixedNow), /data_consent/);
  assert.throws(() => validateEnrollment(adultEnrollment({ course_track: 'other' }), fixedNow), /course_track/);
  assert.throws(() => validateEnrollment(adultEnrollment({ birth_date: '2024-02-30' }), fixedNow), /data válida/);
});

test('rejeita credenciais administrativas óbvias e exige token fornecido', async () => {
  const client = new FirestoreCoursesEmulator({ fetchImpl: async () => fakeResponse({ documents: [] }), now: fixedNow });
  await assert.rejects(client.listEnrollments(), /Forneça um token/);
  await assert.rejects(client.listEnrollments('owner'), /Credenciais admin/);
  await assert.rejects(client.listEnrollments('{"type":"service_account"}'), /Credenciais admin/);
  const payload = Buffer.from(JSON.stringify({ admin: true })).toString('base64url');
  await assert.rejects(client.listEnrollments(`x.${payload}.y`), /claims administrativos/);
});

test('executa POST, GET e PATCH no fake HTTP com token de usuário', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url: new URL(url), init });
    if (init.method === 'POST') return fakeResponse({ name: `projects/${PROJECT_ID}/databases/(default)/documents/course_enrollments/doc-falso-1` }, 200);
    if (init.method === 'GET') return fakeResponse({ documents: [{ name: 'doc-falso-1' }] });
    if (init.method === 'PATCH') return fakeResponse({ name: 'doc-falso-1', fields: { status: { stringValue: 'contatado' } } });
    return fakeResponse({ error: 'unexpected method' }, 405);
  };
  const client = new FirestoreCoursesEmulator({ fetchImpl, now: fixedNow });
  const created = await client.createEnrollment(adultEnrollment(), 'token-usuario-ficticio');
  assert.equal(created.id, 'doc-falso-1');
  assert.equal(created.data.status, 'pendente');
  const listed = await client.listEnrollments('token-usuario-ficticio');
  assert.equal(listed.length, 1);
  const updated = await client.updateEnrollmentStatus('doc-falso-1', 'contatado', 'token-usuario-ficticio');
  assert.equal(updated.fields.status.stringValue, 'contatado');

  assert.deepEqual(calls.map(({ init }) => init.method), ['POST', 'GET', 'PATCH']);
  for (const call of calls) {
    assert.equal(call.url.hostname, '127.0.0.1');
    assert.equal(call.url.port, '8080');
    assert.match(call.url.pathname, new RegExp(`/v1/projects/${PROJECT_ID}/databases/\\(default\\)/documents/course_enrollments`));
    assert.equal(call.init.headers.Authorization, 'Bearer token-usuario-ficticio');
    assert.equal(call.init.redirect, 'error');
  }
  const posted = JSON.parse(calls[0].init.body).fields;
  assert.equal(posted.full_name.stringValue, 'Pessoa de Teste');
  assert.equal(posted.data_consent.booleanValue, true);
  assert.equal(posted.status.stringValue, 'pendente');
  assert.equal(posted.staff_notes, undefined);
  assert.equal(calls[1].url.pathname.endsWith('/course_enrollments'), true);
  assert.equal(calls[2].url.searchParams.getAll('updateMask.fieldPaths').join(','), 'status,updated_at');
  assert.equal(JSON.parse(calls[2].init.body).fields.status.stringValue, 'contatado');
});

test('status e IDs são validados antes de qualquer HTTP', async () => {
  let called = false;
  const client = new FirestoreCoursesEmulator({ fetchImpl: async () => { called = true; return fakeResponse({}); }, now: fixedNow });
  await assert.rejects(client.updateEnrollmentStatus('bad/id', 'contatado', 'token-user'), /ID de inscrição inválido/);
  await assert.rejects(client.updateEnrollmentStatus('doc-1', 'admin', 'token-user'), /Status inválido/);
  assert.equal(called, false);
});
