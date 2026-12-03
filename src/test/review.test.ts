import { describe, it, expect } from "vitest";
import { validateReview, shortlistGroup, canApply, validateApplication, validateParticipationResponse } from "@/lib/review";

const adult = { birth_date: "1995-01-01", guardian_consent: false, guardian_name: null };
const minor = { birth_date: `${new Date().getFullYear() - 15}-01-01`, guardian_consent: false, guardian_name: null };

describe("revisão de cadastro", () => {
  it("aprova adulto sem observação", () => expect(validateReview("aprovado", "", adult, false)).toBeNull());
  it("reprovar exige motivo", () => expect(validateReview("reprovado", "", adult, false)).not.toBeNull());
  it("ajustes exige descrição", () => expect(validateReview("ajustes", "ok", adult, false)).not.toBeNull());
  it("menor sem consentimento não aprova", () => expect(validateReview("aprovado", "", minor, true)).toMatch(/responsável/));
  it("menor com consentimento precisa de conferência", () =>
    expect(validateReview("aprovado", "", { ...minor, guardian_consent: true, guardian_name: "Mãe" }, false)).toMatch(/Confirme/));
  it("menor completo aprova", () =>
    expect(validateReview("aprovado", "", { ...minor, guardian_consent: true, guardian_name: "Mãe" }, true)).toBeNull());
});

describe("shortlist", () => {
  it("agrupa status", () => {
    expect(shortlistGroup("contratado")).toBe("selecionados");
    expect(shortlistGroup("reserva")).toBe("reservas");
    expect(shortlistGroup("indisponivel")).toBe("reprovados");
    expect(shortlistGroup("convite_recebido")).toBe("pendentes");
  });
});

describe("inscrição", () => {
  it("só casting aberto e no prazo", () => {
    expect(canApply({ mode: "aberto", status: "aberto", deadline: "2026-12-10" }, "2026-12-02")).toBe(true);
    expect(canApply({ mode: "privado", status: "aberto", deadline: null }, "2026-12-02")).toBe(false);
    expect(canApply({ mode: "aberto", status: "aberto", deadline: "2026-12-01" }, "2026-12-02")).toBe(false);
  });
  it("exige disponibilidade e limita as mensagens", () => {
    expect(validateApplication("", "")).toMatch(/disponibilidade/);
    expect(validateApplication("Dia inteiro", "")).toBeNull();
    expect(validateApplication("Dia inteiro", "x".repeat(1001))).toMatch(/1000/);
  });
});

describe("resposta de disponibilidade", () => {
  it("permite atualizar uma resposta ainda pendente", () => {
    expect(validateParticipationResponse("disponivel", "indisponivel", "Surgiu um compromisso")).toBeNull();
    expect(validateParticipationResponse("convite_recebido", "disponivel", "")).toBeNull();
  });
  it("bloqueia alteração após seleção e exige detalhes ao pedir informações", () => {
    expect(validateParticipationResponse("selecionado", "indisponivel", "")).toMatch(/não aceita/);
    expect(validateParticipationResponse("convite_recebido", "info_solicitada", "oi")).toMatch(/informações/);
  });
});
