import { PARTICIPATION_STATUS } from "./constants";
import { calcAge } from "./model-utils";
import { SHORTLIST_GROUPS, shortlistGroup } from "./review";

export type CastingExportRow = {
  status: string;
  source: string;
  availability_note: string | null;
  model_message: string | null;
  staff_notes: string | null;
  responded_at: string | null;
  models: {
    full_name: string;
    artistic_name: string | null;
    whatsapp: string | null;
    instagram: string | null;
    city: string | null;
    state: string | null;
    birth_date: string | null;
    height_cm: number | null;
    categories: string[];
  } | null;
};

function cell(value: string | number | null | undefined) {
  let text = value == null ? "" : String(value);
  // Impede que textos cadastrados sejam interpretados como fórmulas por planilhas.
  if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function castingParticipantsCsv(rows: CastingExportRow[]) {
  const headers = ["Grupo", "Status", "Nome artístico", "Nome completo", "WhatsApp", "Instagram", "Cidade", "UF", "Idade", "Altura (cm)", "Categorias", "Origem", "Disponibilidade informada", "Mensagem do modelo", "Notas da equipe", "Respondido em"];
  const groupLabels = Object.fromEntries(SHORTLIST_GROUPS);
  const lines = rows.map((p) => {
    const m = p.models;
    return [
      groupLabels[shortlistGroup(p.status)], PARTICIPATION_STATUS[p.status] ?? p.status,
      m?.artistic_name, m?.full_name, m?.whatsapp, m?.instagram, m?.city, m?.state,
      calcAge(m?.birth_date), m?.height_cm, m?.categories.join(", "), p.source,
      p.availability_note, p.model_message, p.staff_notes, p.responded_at,
    ].map(cell).join(";");
  });
  return `\uFEFF${[headers.map(cell).join(";"), ...lines].join("\r\n")}`;
}

export function downloadCastingCsv(castingTitle: string, rows: CastingExportRow[]) {
  const blob = new Blob([castingParticipantsCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const slug = castingTitle.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "casting";
  anchor.href = url;
  anchor.download = `shortlist-${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
