import { isMinor } from "./model-utils";

export type ReviewAction = "aprovado" | "reprovado" | "ajustes";

/** Regras de revisão do cadastro. Retorna a mensagem de erro ou null quando a ação é permitida. */
export function validateReview(
  action: ReviewAction,
  notes: string,
  m: { birth_date: string | null; guardian_consent: boolean; guardian_name: string | null },
  minorReviewed: boolean,
): string | null {
  const n = notes.trim();
  if (n.length > 1000) return "A observação deve ter no máximo 1000 caracteres.";
  if ((action === "reprovado" || action === "ajustes") && n.length < 5)
    return action === "ajustes" ? "Descreva os ajustes solicitados (mín. 5 caracteres)." : "Informe o motivo da reprovação (mín. 5 caracteres).";
  if (action === "aprovado" && isMinor(m.birth_date)) {
    if (!m.guardian_name || !m.guardian_consent) return "Modelo menor de idade: falta o consentimento do responsável legal.";
    if (!minorReviewed) return "Confirme a conferência da documentação do menor antes de aprovar.";
  }
  return null;
}

export type ShortlistGroup = "selecionados" | "pre" | "reservas" | "pendentes" | "reprovados";
export const SHORTLIST_GROUPS: [ShortlistGroup, string][] = [
  ["selecionados", "Selecionados"], ["pre", "Pré-selecionados"], ["reservas", "Reservas"], ["pendentes", "Pendentes"], ["reprovados", "Reprovados / indisponíveis"],
];
export function shortlistGroup(status: string): ShortlistGroup {
  if (["selecionado", "confirmado", "contratado"].includes(status)) return "selecionados";
  if (status === "pre_selecionado") return "pre";
  if (status === "reserva") return "reservas";
  if (["reprovado", "indisponivel"].includes(status)) return "reprovados";
  return "pendentes";
}

/** Modelo pode se inscrever? */
export function canApply(c: { mode: string; status: string; deadline: string | null }, today = new Date().toISOString().slice(0, 10)) {
  return c.mode === "aberto" && ["aberto", "inscricoes_abertas"].includes(c.status) && (!c.deadline || c.deadline >= today);
}
export const RESPONDABLE = ["convite_recebido", "aguardando_resposta", "inscrito", "disponivel", "indisponivel", "info_solicitada"];

export function validateApplication(availability: string, message: string) {
  if (availability.trim().length < 3) return "Descreva sua disponibilidade (mín. 3 caracteres).";
  if (availability.trim().length > 500) return "A disponibilidade deve ter no máximo 500 caracteres.";
  if (message.trim().length > 1000) return "A mensagem deve ter no máximo 1000 caracteres.";
  return null;
}

export type ParticipationResponse = "disponivel" | "indisponivel" | "info_solicitada";
export function validateParticipationResponse(status: string, response: ParticipationResponse, message: string) {
  if (!RESPONDABLE.includes(status)) return "Esta participação não aceita mais alterações de disponibilidade.";
  if (response === "info_solicitada" && message.trim().length < 5) return "Escreva quais informações você precisa (mín. 5 caracteres).";
  if (message.trim().length > 1000) return "A mensagem deve ter no máximo 1000 caracteres.";
  return null;
}
