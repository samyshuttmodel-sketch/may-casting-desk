"use strict";
const { validateEnrollment } = require("./firestore-emulator-client.cjs");
const ENDPOINT = "http://127.0.0.1:8080/v1/projects/demo-may-casting-desk/databases/(default)/documents/course_enrollments";
function firestoreValue(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  return { stringValue: value };
}
function encodeEnrollment(record) {
  return { fields: Object.fromEntries(Object.entries(record).map(([key, value]) => [key, firestoreValue(value)])) };
}
async function submitEnrollment(input, fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== "function") throw new TypeError("A Fetch implementation is required");
  const record = validateEnrollment(input, () => new Date());
  const response = await fetchImpl(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(encodeEnrollment(record)),
  });
  if (!response.ok) throw new Error(`Firestore Emulator rejected enrollment (${response.status})`);
  return response.json();
}
module.exports = { submitEnrollment };
