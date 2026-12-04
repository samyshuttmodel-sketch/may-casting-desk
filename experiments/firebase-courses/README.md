# Firebase Courses — emulator-only experiment

**Never use this module in production.** Everything here is isolated under `experiments/firebase-courses`; it does not connect to the app or Supabase. `firebase.json` loads the local Firestore rules and pins the emulator to loopback port 8080 with demo project `demo-may-casting-desk`. Do not deploy these rules or point the experiment at a real Firebase project.

## Run tests locally

Install dependencies in this directory, then run `npm test` (Node.js 20+ and Java required). The unit suite is offline. The rules suite starts Firestore Emulator and calls its REST API using synthetic data and unsecured fake emulator tokens; it makes no production requests.

## Rules and client

- Default deny except the `course_enrollments` collection.
- Public intake `create` accepts an exact schema, typed/limited values, `data_consent: true`, initial `status: "pendente"`, and ISO UTC timestamps. Adults must have null guardian details and false guardian consent; `kids_teens` requires guardian name/phone and true guardian consent.
- `public-enrollment-client.cjs` submits to the fixed local demo endpoint without an Authorization header. This is for the public intake path only; it is not integrated into the app. The existing client handles staff operations.
- Only staff may read/list or update, requiring both custom claims `course_staff == true` and `staff_uid == request.auth.uid`. The claim must be issued by a trusted backend; signing in alone is not authorization. Updates are limited to status and updated timestamp; deletion is always denied.
- Public writes can be abused; no rate limiting or bot mitigation is included. Date validation checks format, not calendar validity. Treat this only as an emulator prototype, not a compliance or security certification. Before any real service, design trusted Firebase Auth/custom-claim issuance, abuse controls, privacy/retention protections, and a reviewed production deployment separately.

No real user data, credentials, service accounts, or deployed Firebase resources belong here.
