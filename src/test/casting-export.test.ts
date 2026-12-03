import { describe, expect, it } from "vitest";
import { castingParticipantsCsv, type CastingExportRow } from "@/lib/casting-export";

const row: CastingExportRow = {
  status: "selecionado", source: "convite", availability_note: "Integral", model_message: "Posso chegar às 8h", staff_notes: "Confirmar transporte", responded_at: "2026-12-03T10:00:00Z",
  models: { full_name: "Maria; Silva", artistic_name: "Maria", whatsapp: "+55 11 99999-9999", instagram: "@maria", city: "São Paulo", state: "SP", birth_date: "2000-12-03", height_cm: 176, categories: ["fashion", "beauty"] },
};

describe("exportação da shortlist", () => {
  it("exporta o grupo, os dados do modelo e os textos com separador brasileiro", () => {
    const csv = castingParticipantsCsv([row]);
    expect(csv).toContain('"Selecionados";"Selecionado";"Maria";"Maria; Silva"');
    expect(csv).toContain('"Integral";"Posso chegar às 8h";"Confirmar transporte"');
    expect(csv).toContain('"26";"176";"fashion, beauty"');
    expect(csv.startsWith("\uFEFF")).toBe(true);
  });

  it("neutraliza fórmulas vindas de campos de texto", () => {
    const csv = castingParticipantsCsv([{ ...row, model_message: "=2+2" }]);
    expect(csv).toContain('"\'=2+2"');
  });
});
