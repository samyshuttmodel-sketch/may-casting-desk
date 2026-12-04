'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { submitEnrollment } = require('../public-enrollment-client.cjs');
const record = {
  full_name: 'Pessoa Fictícia', birth_date: '1995-04-12', email: 'sintetico@example.invalid',
  phone: '+55 11 99999-0000', course_track: 'adults', data_consent: true,
};
test('public intake submits raw validated fields only to fixed loopback mediator', async () => {
  let captured;
  const result = await submitEnrollment(record, async (url, options) => {
    captured = { url, options };
    return { ok: true, status: 201, json: async () => ({ id: 'synthetic' }) };
  });
  assert.equal(captured.url, 'http://127.0.0.1:8090/enroll');
  assert.equal(captured.options.method, 'POST');
  assert.equal(Object.hasOwn(captured.options.headers, 'Authorization'), false);
  const body = JSON.parse(captured.options.body);
  assert.equal(body.data_consent, true);
  assert.equal(body.status, undefined);
  assert.equal(body.created_at, undefined);
  assert.deepEqual(result, { id: 'synthetic' });
});
test('public intake rejects invalid client data before network access (UX only)', async () => {
  let called = false;
  await assert.rejects(() => submitEnrollment({ ...record, data_consent: false }, async () => { called = true; }));
  assert.equal(called, false);
});
