'use strict';

// Emulator-only intake mediator. This module is deliberately not a production server.
const http = require('node:http');
const { validateEnrollment, encodeFirestoreFields, PROJECT_ID } = require('./firestore-emulator-client.cjs');

const HOST = '127.0.0.1';
const PORT = 8090;
const EMULATOR_HOST = '127.0.0.1:8080';
const COLLECTION_URL = `http://${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents/course_enrollments`;
const MAX_BODY_BYTES = 16 * 1024;
const ALLOWED_INPUT_FIELDS = new Set([
  'full_name', 'birth_date', 'email', 'phone', 'course_track',
  'guardian_name', 'guardian_phone', 'guardian_relation', 'guardian_consent',
  'data_consent', 'availability',
]);

function assertDemoEnvironment(env = process.env) {
  if (env.RUN_DEMO_MEDIATOR !== '1' || env.GCLOUD_PROJECT !== PROJECT_ID || env.FIRESTORE_EMULATOR_HOST !== EMULATOR_HOST) {
    throw new Error('Mediador bloqueado: exige RUN_DEMO_MEDIATOR=1 e o projeto/emulador demo local fixo.');
  }
  if (env.GOOGLE_APPLICATION_CREDENTIALS || env.FIREBASE_SERVICE_ACCOUNT_KEY || env.FIREBASE_ADMIN_SDK_JSON) {
    throw new Error('Mediador bloqueado: variáveis de credenciais não são permitidas.');
  }
}

class InMemoryRateLimiter {
  constructor({ limit = 5, windowMs = 60_000, maxKeys = 10_000 } = {}) {
    if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(windowMs) || windowMs < 1 ||
        !Number.isSafeInteger(maxKeys) || maxKeys < 1) throw new TypeError('Limites inválidos.');
    this.limit = limit;
    this.windowMs = windowMs;
    this.maxKeys = maxKeys;
    this.buckets = new Map();
  }

  consume(key, now = Date.now()) {
    if (typeof key !== 'string' || key.length === 0 || !Number.isFinite(now)) return false;
    let bucket = this.buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      if (!bucket && this.buckets.size >= this.maxKeys) {
        for (const [candidate, value] of this.buckets) if (now >= value.resetAt) this.buckets.delete(candidate);
        if (this.buckets.size >= this.maxKeys) return false;
      }
      bucket = { count: 0, resetAt: now + this.windowMs };
      this.buckets.set(key, bucket);
    }
    if (bucket.count >= this.limit) return false;
    bucket.count += 1;
    return true;
  }
}

function isLoopbackAddress(address) {
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}
function send(res, status, body) {
  const serialized = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(serialized), 'cache-control': 'no-store' });
  res.end(serialized);
}
async function readJson(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) throw Object.assign(new Error('Content-Type deve ser application/json.'), { status: 415 });
  const parts = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error('Corpo excede o limite permitido.'), { status: 413 });
    parts.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(parts).toString('utf8')); }
  catch { throw Object.assign(new Error('JSON inválido.'), { status: 400 }); }
}

function createMediatorServer({ env = process.env, now = () => new Date(), fetchImpl = globalThis.fetch,
  limiter = new InMemoryRateLimiter() } = {}) {
  assertDemoEnvironment(env);
  if (typeof now !== 'function' || typeof fetchImpl !== 'function' || !limiter || typeof limiter.consume !== 'function') throw new TypeError('Dependências do mediador inválidas.');
  return http.createServer(async (req, res) => {
    if (!isLoopbackAddress(req.socket.remoteAddress)) return send(res, 403, { error: 'Somente conexões loopback são aceitas.' });
    if (req.method !== 'POST' || req.url !== '/enroll') return send(res, 404, { error: 'Rota não encontrada.' });
    // Forwarded headers are ignored; one process uses only the actual socket peer as bucket key.
    if (!limiter.consume(req.socket.remoteAddress, now().getTime())) return send(res, 429, { error: 'Limite de tentativas do protótipo excedido.' });

    let input;
    try { input = await readJson(req); }
    catch (error) { return send(res, error.status || 400, { error: error.message }); }
    if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !ALLOWED_INPUT_FIELDS.has(key))) {
      return send(res, 400, { error: 'Campos inesperados ou inscrição inválida.' });
    }

    let record;
    try { record = validateEnrollment(input, now); }
    catch (error) { return send(res, 400, { error: error.message }); }

    try {
      // `owner` is Firestore Emulator's local-only rules bypass; never accepted from caller.
      // Destination is a constant loopback URL, redirects are rejected, no service credentials are used.
      const response = await fetchImpl(COLLECTION_URL, {
        method: 'POST', redirect: 'error',
        headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
        body: JSON.stringify(encodeFirestoreFields(record)),
      });
      if (!response.ok) return send(res, 502, { error: 'O emulador recusou a inscrição.' });
      const created = await response.json();
      const id = typeof created?.name === 'string' ? created.name.split('/').pop() : null;
      if (!id) return send(res, 502, { error: 'Resposta inesperada do emulador.' });
      return send(res, 201, { id });
    } catch {
      return send(res, 503, { error: 'Mediador indisponível; nenhuma confirmação foi emitida.' });
    }
  });
}

if (require.main === module) {
  try {
    assertDemoEnvironment(process.env);
    const server = createMediatorServer();
    server.listen(PORT, HOST, () => process.stdout.write(`Mediador demo ouvindo apenas em http://${HOST}:${PORT}\n`));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
module.exports = { createMediatorServer, InMemoryRateLimiter, assertDemoEnvironment, HOST, PORT, COLLECTION_URL };
