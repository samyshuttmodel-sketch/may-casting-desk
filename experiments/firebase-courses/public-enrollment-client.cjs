'use strict';
const { validateEnrollment } = require('./firestore-emulator-client.cjs');
const ENDPOINT = 'http://127.0.0.1:8090/enroll';
const INPUT_FIELDS = [
  'full_name', 'birth_date', 'email', 'phone', 'course_track', 'guardian_name',
  'guardian_phone', 'guardian_relation', 'guardian_consent', 'data_consent', 'availability',
];
async function submitEnrollment(input, fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== 'function') throw new TypeError('A Fetch implementation is required');
  // Client validation improves feedback only. The mediator independently revalidates every field.
  const normalized = validateEnrollment(input, () => new Date());
  const body = Object.fromEntries(INPUT_FIELDS.map(key => [key, normalized[key]]));
  const response = await fetchImpl(ENDPOINT, {
    method: 'POST', redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Demo enrollment mediator rejected enrollment (${response.status})`);
  return response.json();
}
module.exports = { submitEnrollment };
