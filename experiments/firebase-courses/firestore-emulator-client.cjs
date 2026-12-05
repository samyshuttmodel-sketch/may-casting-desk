'use strict';

// Experimental Firestore REST client. Intentionally confined to the local emulator.
const PROJECT_ID = 'demo-may-casting-desk';
const COLLECTION = 'course_enrollments';
const DEFAULT_EMULATOR_URL = 'http://127.0.0.1:8080';
const AGE_TIME_ZONE = 'America/Sao_Paulo';
const LIST_PAGE_SIZE = 1000;
const MAX_LIST_PAGES = 1000;
const COURSE_TRACKS = new Set(['adults', 'kids_teens']);
const STATUSES = new Set(['pendente', 'contatado', 'matriculado', 'lista_espera', 'recusado']);
const ALLOWED_OPTIONS = new Set(['emulatorUrl', 'fetchImpl', 'now']);

function validateEmulatorUrl(value = DEFAULT_EMULATOR_URL) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new TypeError('emulatorUrl precisa ser uma URL HTTP local válida.');
  }
  const host = url.hostname.toLowerCase();
  const localLiteral = host === '127.0.0.1' || host === '[::1]';
  if (!localLiteral || url.protocol !== 'http:' || !url.port || url.username || url.password ||
      (url.pathname !== '' && url.pathname !== '/') || url.search || url.hash) {
    throw new TypeError('Somente o Firestore Emulator em http://127.0.0.1 ou http://[::1], com porta explícita, é permitido.');
  }
  return `${url.origin}/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
}

function assertUserToken(token) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new TypeError('Forneça um token de usuário para o emulador.');
  }
  const clean = token.trim();
  if (/^(owner|admin|admin-token)$/i.test(clean) || /-----BEGIN [^-]*PRIVATE KEY-----|service[_ -]?account|firebase-admin/i.test(clean) ||
      clean.startsWith('{') || clean.startsWith('[')) {
    throw new TypeError('Credenciais admin/service account não são aceitas; use apenas token de usuário de teste.');
  }
  // Reject obvious admin/service-account claims when a JWT is supplied. This is a guardrail,
  // not token verification; the emulator and future production rules must enforce authorization.
  const pieces = clean.split('.');
  if (pieces.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(pieces[1], 'base64url').toString('utf8'));
      const firebaseClaims = payload.firebase || {};
      if (payload.admin === true || payload.role === 'admin' ||
          (Array.isArray(payload.roles) && payload.roles.includes('admin')) ||
          firebaseClaims.admin === true || /service[_ -]?account/i.test(String(payload.iss || ''))) {
        throw new TypeError('Token com claims administrativos não é aceito.');
      }
    } catch (error) {
      if (error instanceof TypeError && error.message === 'Token com claims administrativos não é aceito.') throw error;
      // O token pode ser opaco ou um JWT de teste não decodificável; nunca o validamos aqui.
    }
  }
  return clean;
}

function ageOn(dateString, now) {
  if (typeof dateString !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    throw new TypeError('birth_date deve estar no formato YYYY-MM-DD.');
  }
  const [year, month, day] = dateString.split('-').map(Number);
  // setUTCFullYear avoids Date.UTC's special handling of years 00–99.
  const birth = new Date(0);
  birth.setUTCHours(0, 0, 0, 0);
  birth.setUTCFullYear(year, month - 1, day);
  if (birth.getUTCFullYear() !== year || birth.getUTCMonth() !== month - 1 || birth.getUTCDate() !== day) {
    throw new TypeError('birth_date não é uma data válida.');
  }
  if (typeof now !== 'function') throw new TypeError('Relógio de validação inválido.');
  const instant = now();
  if (!(instant instanceof Date) || !Number.isFinite(instant.getTime())) throw new TypeError('Relógio de validação inválido.');
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: AGE_TIME_ZONE,
    calendar: 'gregory',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(instant);
  const local = Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)]));
  let age = local.year - year;
  if (local.month < month || (local.month === month && local.day < day)) age -= 1;
  return age;
}

function text(value, field, min, max) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
    throw new TypeError(`${field} deve ter entre ${min} e ${max} caracteres.`);
  }
  return value.trim();
}

function validateEnrollment(input, now) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Inscrição inválida.');
  if (typeof now !== 'function') throw new TypeError('Relógio de validação inválido.');
  const instant = now();
  if (!(instant instanceof Date) || !Number.isFinite(instant.getTime())) throw new TypeError('Relógio de validação inválido.');
  const fixedNow = () => instant;
  const full_name = text(input.full_name, 'full_name', 3, 120);
  const birth_date = input.birth_date;
  const age = ageOn(birth_date, fixedNow);
  const email = text(input.email, 'email', 3, 255);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new TypeError('email inválido.');
  const phone = text(input.phone, 'phone', 8, 30);
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 30) throw new TypeError('phone deve conter de 8 a 30 dígitos.');
  if (!COURSE_TRACKS.has(input.course_track)) throw new TypeError('course_track deve ser adults ou kids_teens.');
  if (input.course_track === 'adults' && age < 18) throw new TypeError('A modalidade adults exige idade mínima de 18 anos.');
  if (input.course_track === 'kids_teens' && (age < 5 || age >= 18)) throw new TypeError('A modalidade kids_teens atende pessoas de 5 a 17 anos.');
  if (input.data_consent !== true) throw new TypeError('data_consent precisa ser true para enviar a inscrição.');
  if (input.course_track === 'kids_teens') {
    text(input.guardian_name, 'guardian_name', 3, 120);
    const guardianDigits = typeof input.guardian_phone === 'string' ? input.guardian_phone.replace(/\D/g, '') : '';
    if (guardianDigits.length < 8 || guardianDigits.length > 30) throw new TypeError('guardian_phone deve conter de 8 a 30 dígitos.');
    if (input.guardian_consent !== true) throw new TypeError('guardian_consent precisa ser true para menores de idade.');
  } else if (input.guardian_consent === true || input.guardian_name != null || input.guardian_phone != null || input.guardian_relation != null) {
    throw new TypeError('Dados e consentimento de responsável são aceitos apenas para kids_teens.');
  }
  if (input.availability != null && (typeof input.availability !== 'string' || input.availability.length > 500)) {
    throw new TypeError('availability deve ter até 500 caracteres.');
  }

  const record = {
    full_name,
    birth_date,
    email,
    phone,
    course_track: input.course_track,
    guardian_name: input.course_track === 'kids_teens' ? input.guardian_name.trim() : null,
    guardian_phone: input.course_track === 'kids_teens' ? input.guardian_phone.trim() : null,
    guardian_relation: input.course_track === 'kids_teens' && input.guardian_relation != null
      ? text(input.guardian_relation, 'guardian_relation', 1, 80) : null,
    guardian_consent: input.course_track === 'kids_teens' ? true : input.guardian_consent === true,
    data_consent: true,
    availability: input.availability == null ? null : input.availability.trim(),
    status: 'pendente',
    created_at: instant.toISOString(),
    updated_at: instant.toISOString(),
  };
  return record;
}

function encodeFirestoreFields(record) {
  const fields = {};
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === 'boolean') fields[key] = { booleanValue: value };
    else if (value === null) fields[key] = { nullValue: null };
    else fields[key] = { stringValue: String(value) };
  }
  return { fields };
}

function assertDocumentId(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,150}$/.test(id)) throw new TypeError('ID de inscrição inválido.');
  return id;
}

class FirestoreCoursesEmulator {
  constructor(options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('Opções inválidas.');
    for (const key of Object.keys(options)) {
      if (!ALLOWED_OPTIONS.has(key)) throw new TypeError(`Opção não permitida: ${key}. Credenciais/admin não são aceitos.`);
    }
    this.documentsUrl = validateEmulatorUrl(options.emulatorUrl);
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
    if (typeof this.fetchImpl !== 'function') throw new TypeError('fetch não está disponível.');
    this.now = options.now || (() => new Date());
    if (typeof this.now !== 'function') throw new TypeError('now precisa ser uma função.');
  }

  async request(url, method, token, body) {
    const userToken = assertUserToken(token);
    const response = await this.fetchImpl(url, {
      method,
      redirect: 'error',
      headers: {
        Authorization: `Bearer ${userToken}`,
        'Content-Type': 'application/json',
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const raw = await response.text();
    let parsed = null;
    if (raw) {
      try { parsed = JSON.parse(raw); } catch { throw new Error('Resposta JSON inválida do Firestore Emulator.'); }
    }
    if (!response.ok) throw new Error(`Firestore Emulator respondeu HTTP ${response.status}.`);
    return parsed;
  }

  async createEnrollment() {
    throw new Error('Escrita direta bloqueada. Inscrições de demonstração só podem passar pelo mediador local validado.');
  }

  async listEnrollments(userToken) {
    const documents = [];
    const seenPageTokens = new Set();
    let pageToken = null;
    for (let page = 0; page < MAX_LIST_PAGES; page += 1) {
      const url = new URL(`${this.documentsUrl}/${COLLECTION}`);
      url.searchParams.set('pageSize', String(LIST_PAGE_SIZE));
      if (pageToken !== null) {
        if (seenPageTokens.has(pageToken)) throw new Error('Firestore Emulator repetiu pageToken; listagem abortada.');
        seenPageTokens.add(pageToken);
        url.searchParams.set('pageToken', pageToken);
      }

      const result = await this.request(url.toString(), 'GET', userToken);
      if (!result || typeof result !== 'object' || Array.isArray(result) || !Array.isArray(result.documents)) {
        throw new Error('Resposta de listagem inválida do Firestore Emulator; nenhum resultado parcial será retornado.');
      }
      if (result.documents.some(document => !document || typeof document !== 'object' || Array.isArray(document) || typeof document.name !== 'string')) {
        throw new Error('Documento inválido na listagem do Firestore Emulator; nenhum resultado parcial será retornado.');
      }
      documents.push(...result.documents);

      const nextPageToken = result.nextPageToken;
      if (nextPageToken == null || nextPageToken === '') return documents;
      if (typeof nextPageToken !== 'string') {
        throw new Error('nextPageToken inválido do Firestore Emulator; nenhum resultado parcial será retornado.');
      }
      if (seenPageTokens.has(nextPageToken)) throw new Error('Firestore Emulator repetiu pageToken; listagem abortada.');
      pageToken = nextPageToken;
    }
    throw new Error(`Listagem excedeu o limite de ${MAX_LIST_PAGES} páginas; nenhum resultado parcial será retornado.`);
  }

  async updateEnrollmentStatus(id, status, userToken) {
    const safeId = assertDocumentId(id);
    if (!STATUSES.has(status)) throw new TypeError('Status inválido.');
    const url = new URL(`${this.documentsUrl}/${COLLECTION}/${encodeURIComponent(safeId)}`);
    url.searchParams.append('updateMask.fieldPaths', 'status');
    url.searchParams.append('updateMask.fieldPaths', 'updated_at');
    const updatedAt = this.now().toISOString();
    const result = await this.request(url.toString(), 'PATCH', userToken, {
      fields: { status: { stringValue: status }, updated_at: { stringValue: updatedAt } },
    });
    return result;
  }
}

module.exports = {
  FirestoreCoursesEmulator,
  PROJECT_ID,
  DEFAULT_EMULATOR_URL,
  validateEmulatorUrl,
  validateEnrollment,
  assertUserToken,
  encodeFirestoreFields,
};
