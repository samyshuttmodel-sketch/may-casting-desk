/**
 * MAY COMPANY — Google Sheets bridge for course enrollments
 *
 * Deploy as a Web App. Store BRIDGE_TOKEN in Script Properties.
 * Configure the Toqi webhook to POST JSON to the deployment URL with
 * ?key=BRIDGE_TOKEN. Do not expose this URL/token in browser code.
 */

const TAB_BY_COURSE = {
  adults: "Mercado Internacional",
  kids_teens: "Kids & Teens",
};

const HEADERS = {
  adults: [
    "ID", "Data da inscrição", "Nome completo", "Nascimento", "E-mail",
    "Telefone", "Curso", "Disponibilidade", "Status"
  ],
  kids_teens: [
    "ID", "Data da inscrição", "Nome do aluno", "Nascimento", "E-mail",
    "Telefone", "Responsável", "Contato do responsável", "Parentesco",
    "Autorização", "Consentimento", "Status"
  ],
};

function doPost(e) {
  try {
    assertAuthorized_(e);
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const result = appendEnrollment_(body);
    return json_(result);
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function doGet(e) {
  try {
    assertAuthorized_(e);
    const course = String((e.parameter && e.parameter.course) || "");
    if (!TAB_BY_COURSE[course]) throw new Error("Curso inválido.");
    const sheet = getSheet_(course);
    const values = sheet.getDataRange().getValues();
    const headers = values.shift() || [];
    const records = values.filter(row => row.some(cell => cell !== "")).map(row => {
      const item = {};
      headers.forEach((header, index) => item[header] = row[index]);
      return item;
    });
    return json_({ ok: true, course, records });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function appendEnrollment_(input) {
  const course = String(input.course_track || input.course || "");
  if (!TAB_BY_COURSE[course]) throw new Error("course_track deve ser adults ou kids_teens.");
  const externalId = String(input.submission_id || input.id || "").trim();
  if (!externalId) throw new Error("submission_id é obrigatório para impedir duplicidades em reenvios.");
  const name = String(input.full_name || input.student_name || "").trim();
  const birthDate = String(input.birth_date || "").trim();
  const email = String(input.email || "").trim().toLowerCase();
  const phone = String(input.phone || "").trim();
  if (!name || !birthDate || !email || !phone) throw new Error("Nome, nascimento, e-mail e telefone são obrigatórios.");

  const sheet = getSheet_(course);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues().flat();
    if (ids.includes(externalId)) return { ok: true, duplicate: true, id: externalId };
  }

  const now = new Date();
  let row;
  if (course === "adults") {
    row = [externalId, now, name, birthDate, email, phone, "Preparação para o Mercado Internacional", String(input.availability || ""), "pendente"];
  } else {
    if (!input.guardian_name || !input.guardian_phone || input.guardian_consent !== true) {
      throw new Error("Para Kids & Teens, responsável, telefone e autorização são obrigatórios.");
    }
    row = [
      externalId, now, name, birthDate, email, phone,
      String(input.guardian_name), String(input.guardian_phone),
      String(input.guardian_relation || ""), "Sim",
      input.data_consent === true ? "Sim" : "Não", "pendente"
    ];
  }
  sheet.appendRow(row);
  return { ok: true, duplicate: false, id: externalId };
}

function getSheet_(course) {
  const name = TAB_BY_COURSE[course];
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error("A aba '" + name + "' não foi encontrada.");
  const headers = HEADERS[course];
  if (sheet.getLastRow() === 0) sheet.appendRow(headers);
  const current = sheet.getRange(1, 1, 1, headers.length).getDisplayValues()[0];
  if (current.join("|") !== headers.join("|")) {
    throw new Error("Os cabeçalhos da aba '" + name + "' não correspondem ao padrão esperado. Nenhuma linha foi alterada.");
  }
  return sheet;
}

function assertAuthorized_(e) {
  const expected = PropertiesService.getScriptProperties().getProperty("BRIDGE_TOKEN");
  const supplied = e && e.parameter && e.parameter.key;
  if (!expected || !supplied || supplied !== expected) throw new Error("Não autorizado.");
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

/** Run manually once in the Apps Script editor to validate tabs and headers. */
function validateSetup() {
  getSheet_("adults");
  getSheet_("kids_teens");
}
