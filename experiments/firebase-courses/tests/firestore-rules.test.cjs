"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const BASE = "http://127.0.0.1:8080/v1/projects/demo-may-casting-desk/databases/(default)/documents";
const uid = () => randomUUID().replaceAll("-", "");
const encValue = v => v === null ? { nullValue: null } : typeof v === "boolean" ? { booleanValue: v } : { stringValue: String(v) };
const encode = data => ({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, encValue(v)])) });
function token(user, claims = {}) {
  const payload = { iss: "https://securetoken.google.com/demo-may-casting-desk", aud: "demo-may-casting-desk", auth_time: 0, user_id: user, sub: user, iat: 0, exp: 4102444800, firebase: { sign_in_provider: "custom" }, ...claims };
  return `e30.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.sig`;
}
async function call(method, path, data, bearer, query = "") {
  const headers = { "Content-Type": "application/json" };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const response = await fetch(`${BASE}${path}${query}`, { method, headers, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
  return { status: response.status, body: await response.text() };
}
const adult = (overrides = {}) => ({ full_name: "Pessoa Fictícia", birth_date: "1995-04-12", email: "sintetico@example.invalid", phone: "+55 11 99999-0000", course_track: "adults", guardian_name: null, guardian_phone: null, guardian_relation: null, guardian_consent: false, data_consent: true, availability: null, status: "pendente", created_at: "2026-12-04T15:00:00.000Z", updated_at: "2026-12-04T15:00:00.000Z", ...overrides });
const kid = (overrides = {}) => adult({ full_name: "Jovem Fictícia", birth_date: "2012-08-20", email: "responsavel@example.invalid", course_track: "kids_teens", guardian_name: "Responsável Fictício", guardian_phone: "+55 11 97777-0000", guardian_relation: "responsável legal", guardian_consent: true, ...overrides });
async function create(data) {
  const r = await call("POST", "/course_enrollments", encode(data));
  let body = {}; try { body = JSON.parse(r.body); } catch {}
  return { ...r, id: body.name?.split("/").pop() };
}
const doc = id => `/course_enrollments/${encodeURIComponent(id)}`;
const staff = token("staff-ficticio", { course_staff: true, staff_uid: "staff-ficticio" });

test("public create allows valid adult and kids forms; kids require guardian consent", async () => {
  assert.equal((await create(adult())).status, 200);
  assert.equal((await create(kid())).status, 200);
  assert.equal((await create(kid({ guardian_consent: false }))).status, 403);
  assert.equal((await create(kid({ guardian_name: null }))).status, 403);
  assert.equal((await create(kid({ guardian_phone: null }))).status, 403);
});

test("create denies extra or missing fields, invalid consent, status and types", async () => {
  const missing = adult(); delete missing.email;
  for (const row of [adult({ staff_notes: "not allowed" }), missing, adult({ data_consent: false }), adult({ status: "matriculado" }), adult({ course_track: "other" }), adult({ birth_date: "12/01/1995" }), adult({ phone: 123456789 })]) {
    assert.equal((await create(row)).status, 403);
  }
});

test("get and list require staff claim bound to authenticated UID", async () => {
  const saved = await create(adult()); assert.equal(saved.status, 200);
  assert.equal((await call("GET", doc(saved.id))).status, 403);
  assert.equal((await call("GET", "/course_enrollments")).status, 403);
  assert.equal((await call("GET", doc(saved.id), undefined, token("ordinary"))).status, 403);
  assert.equal((await call("GET", doc(saved.id), undefined, token("other", { course_staff: true, staff_uid: "staff-ficticio" }))).status, 403);
  assert.equal((await call("GET", doc(saved.id), undefined, staff)).status, 200);
  assert.equal((await call("GET", "/course_enrollments", undefined, staff)).status, 200);
});

test("staff update changes only allowed status and timestamp; escalation and delete fail", async () => {
  const saved = await create(adult()); assert.equal(saved.status, 200);
  const patch = (fields, mask = "status&updateMask.fieldPaths=updated_at") => call("PATCH", doc(saved.id), { fields: encode(fields).fields }, staff, `?updateMask.fieldPaths=${mask}`);
  assert.equal((await patch({ status: "contatado", updated_at: "2026-12-04T16:00:00.000Z" })).status, 200);
  assert.equal((await patch({ status: "admin", updated_at: "2026-12-04T17:00:00.000Z" })).status, 403);
  assert.equal((await patch({ status: "matriculado", updated_at: "invalid" })).status, 403);
  assert.equal((await call("DELETE", doc(saved.id), undefined, staff)).status, 403);
  assert.equal((await call("PATCH", doc(saved.id), { fields: encode({ status: "contatado", updated_at: "2026-12-04T17:00:00.000Z" }).fields }, undefined, "?updateMask.fieldPaths=status&updateMask.fieldPaths=updated_at")).status, 403);
});
