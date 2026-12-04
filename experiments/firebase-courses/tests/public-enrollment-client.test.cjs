"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { submitEnrollment } = require("../public-enrollment-client.cjs");
const record = {
  full_name: "Pessoa Fictícia", birth_date: "1995-04-12", email: "sintetico@example.invalid",
  phone: "+55 11 99999-0000", course_track: "adults", guardian_name: null,
  guardian_phone: null, guardian_relation: null, guardian_consent: false,
  data_consent: true, availability: null, status: "pendente",
  created_at: "2026-12-04T15:00:00.000Z", updated_at: "2026-12-04T15:00:00.000Z",
};
test("public intake posts to fixed demo emulator without Authorization", async () => {
  let captured;
  const result = await submitEnrollment(record, async (url, options) => {
    captured = { url, options };
    return { ok: true, status: 200, json: async () => ({ id: "synthetic" }) };
  });
  assert.equal(captured.url, "http://127.0.0.1:8080/v1/projects/demo-may-casting-desk/databases/(default)/documents/course_enrollments");
  assert.equal(captured.options.method, "POST");
  assert.equal(Object.hasOwn(captured.options.headers, "Authorization"), false);
  assert.equal(JSON.parse(captured.options.body).fields.data_consent.booleanValue, true);
  assert.deepEqual(result, { id: "synthetic" });
});
test("public intake rejects invalid client data before network access", async () => {
  let called = false;
  await assert.rejects(() => submitEnrollment({ ...record, data_consent: false }, async () => { called = true; }));
  assert.equal(called, false);
});
