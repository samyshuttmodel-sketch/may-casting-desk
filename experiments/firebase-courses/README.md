# Firebase Courses — emulator-only experiment

**Never use this module in production.** All files stay under `experiments/firebase-courses`; the experiment is not connected to the app or to Supabase. `firebase.json` pins the Firestore Emulator to loopback port 8080 and the demo project `demo-may-casting-desk`. No deploy command is included. Never deploy these rules or point this experiment at a real Firebase project.

## Security model in this demo

- Firestore Rules **deny every direct create** in `course_enrollments`, for anonymous users and even for synthetic staff claims. Firestore Rules cannot safely establish actual calendar validity or compute an age boundary; this project does not claim otherwise.
- Demo enrollment goes through `enrollment-mediator.cjs`, an HTTP server bound only to `127.0.0.1:8090`. It hard-pins writes to the local emulator at `127.0.0.1:8080`, refuses redirects, requires the exact demo environment, refuses credential environment variables, and validates an allowlisted request schema, real `YYYY-MM-DD` dates, adult age (18+), youth age (5–17), `data_consent === true`, and required guardian fields plus `guardian_consent === true` for youth. It sets status/timestamps itself. The UI's own validation is only for feedback; bypassing it does not bypass the mediator.
- The mediator uses the Firestore Emulator's special local-only `Bearer owner` bypass internally to persist after server-side validation. This is not a real Firebase credential and is never accepted from the caller. Emulator owner-mode can bypass rules by design; do not expose it or use it with a real service. Rules tests use owner mode only to seed synthetic records for staff read/update assertions.
- Consent is only a required boolean assertion in this prototype. It does **not** verify a guardian's identity, authority, signature, or actual informed consent. The test fixtures use fictitious values only.
- Read/list/update still require the `course_staff` custom claim bound to the authenticated UID; deletes and all direct creates are denied. Tokens in tests are synthetic emulator tokens, not verified production identities or a model for issuing real claims.

## Date-of-birth and list semantics (experiment)

`birth_date` is treated as a Gregorian civil date (`YYYY-MM-DD`), and the age check uses the current calendar date in the IANA zone `America/Sao_Paulo`, not the host's UTC date or machine timezone. Assumption at the birthday boundary: the new age applies starting at local midnight; therefore, for example, `2026-12-04T02:59:59.999Z` is still December 3 in São Paulo and `2026-12-04T03:00:00.000Z` is already December 4 (BRT, UTC−3). This is a date-only rule, with no birth time or birthplace. For a February 29 birthday in a non-leap year, the month/day comparison makes the age advance on March 1.

`listEnrollments` follows Firestore REST `nextPageToken` values with `pageSize=1000` and accumulates every page. An HTTP failure, malformed response/document, repeated token, or more than 1,000 pages rejects the entire operation; it never returns a partial array as if complete. The page ceiling is a fail-closed resource guard. Synthetic unit tests exercise multiple pages, later-page failure, malformed results, and token cycles; these tests do not access a Firebase service.

## Prototype anti-abuse controls and limits

The mediator has an in-memory fixed-window limiter (default: 5 requests per 60 seconds per actual loopback socket peer), ignores forwarded-IP headers, caps request bodies at 16 KiB, and caps limiter keys at 10,000. The synchronous Map update is concurrency-tested in one Node process. This is a **single-instance prototype only**: counters reset on restart, do not coordinate between processes/hosts, and do not prevent local resource exhaustion or abuse against a public service. Loopback restriction means it is not a public service. Do not describe this as production rate limiting or bot protection.

## Run tests locally

Requirements: Node.js 20+, npm, and Java for the Firestore Emulator. Install the experiment's dev dependency in this directory, then run `npm test`. `npm run test:unit` is offline; `npm run test:rules` starts only the Firestore Emulator and exercises its REST rules endpoint directly with synthetic input. Unit tests cover invalid dates, underage adults, out-of-range youth, guardian/data consent, injected fields, direct-rule bypass attempts, unauthorized staff operations, mediator authorization errors, request limits, and concurrent limiter use.

To try the local intake path, start only the Firestore Emulator from this directory using the demo project, then run `npm run start:demo` in another terminal. The intake client posts only to the fixed loopback mediator URL. The mediator exits unless the exact emulator/project environment is present.

## Explicit exclusions

No real Firebase/Supabase integration, authentication/claim issuer, service account, credential, real user data, production data store, paid server, deploy, or production security certification is part of this experiment. A boolean cannot prove who gave consent. Any real deployment requires a separate reviewed architecture for identity, trusted claim issuance, consent evidence, privacy/retention, distributed abuse controls, monitoring, and operational security.
