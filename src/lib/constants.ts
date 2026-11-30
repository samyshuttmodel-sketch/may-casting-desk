export const MODEL_CATEGORIES = [
  ["fashion", "Fashion"], ["comercial", "Comercial"], ["editorial", "Editorial"], ["runway", "Runway / Passarela"],
  ["beauty", "Beauty"], ["ecommerce", "E-commerce"], ["plus_size", "Plus size"], ["kids", "Kids"], ["teens", "Teens"],
  ["lifestyle", "Lifestyle"], ["fitness", "Fitness"], ["influencer", "Influencer"], ["ator", "Ator / Atriz"],
  ["figurante", "Figurante"], ["outros", "Outros"],
] as const;
export const categoryLabel = (c: string) => MODEL_CATEGORIES.find(([k]) => k === c)?.[1] ?? c;

export const JOB_TYPES = [
  ["fashion", "Fashion"], ["campanha", "Campanha"], ["editorial", "Editorial"], ["ecommerce", "E-commerce"],
  ["desfile", "Desfile"], ["comercial", "Comercial"], ["beauty", "Beauty"], ["video", "Vídeo"],
  ["publicidade", "Publicidade"], ["evento", "Evento"], ["figurante", "Figurante"], ["outros", "Outros"],
] as const;
export const jobTypeLabel = (c: string) => JOB_TYPES.find(([k]) => k === c)?.[1] ?? c;

export const MODEL_STATUS: Record<string, string> = {
  pendente: "Pendente de aprovação", aprovado: "Aprovado", reprovado: "Reprovado", ajustes: "Ajustes solicitados",
};
export const CASTING_STATUS: Record<string, string> = {
  rascunho: "Rascunho", aberto: "Aberto", convites_enviados: "Convites enviados", inscricoes_abertas: "Inscrições abertas",
  em_selecao: "Em seleção", selecionados: "Selecionados", reserva: "Reserva", finalizado: "Finalizado", cancelado: "Cancelado",
};
export const PARTICIPATION_STATUS: Record<string, string> = {
  inscrito: "Inscrito", convite_recebido: "Convite recebido", aguardando_resposta: "Aguardando resposta",
  disponivel: "Disponível", indisponivel: "Indisponível", selecionado: "Selecionado", pre_selecionado: "Pré-selecionado",
  reserva: "Reserva", reprovado: "Reprovado", confirmado: "Confirmado", contratado: "Contratado", info_solicitada: "Pediu informações",
};
export const STAFF_PARTICIPATION_ACTIONS = ["pre_selecionado", "selecionado", "reserva", "reprovado", "confirmado", "contratado", "aguardando_resposta"] as const;
export const BOOKING_STATUS: Record<string, string> = {
  pre_booking: "Pré-booking", aguardando_confirmacao: "Aguardando confirmação", confirmado: "Confirmado",
  em_andamento: "Em andamento", realizado: "Realizado", aguardando_pagamento: "Aguardando pagamento", pago: "Pago", cancelado: "Cancelado",
};
export const MEDIA_KINDS: Record<string, string> = {
  polaroid: "Polaroids", profissional: "Fotos profissionais", composite: "Composite",
  video_apresentacao: "Vídeo de apresentação", video_passarela: "Vídeo de passarela",
};
export const DOC_KINDS: Record<string, string> = {
  rg: "RG", cpf: "CPF", drt: "DRT", passaporte: "Passaporte", alvara: "Alvará judicial",
  autorizacao: "Autorização do responsável", contrato: "Contrato", outro: "Outro",
};
export const UF = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
