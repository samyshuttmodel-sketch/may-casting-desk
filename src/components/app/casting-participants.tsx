import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Download, Search, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { modelsQuery, participantsQuery, type Casting, type Model, type Participant } from "@/lib/queries";
import { PARTICIPATION_STATUS, STAFF_PARTICIPATION_ACTIONS, categoryLabel } from "@/lib/constants";
import { calcAge } from "@/lib/model-utils";
import { isCompatible } from "@/lib/compat";
import { canApply, RESPONDABLE, SHORTLIST_GROUPS, shortlistGroup, validateApplication, validateParticipationResponse, type ParticipationResponse } from "@/lib/review";
import { downloadCastingCsv, type CastingExportRow } from "@/lib/casting-export";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { EmptyState, Field, SignedImage, Tag, selectClass, statusTone } from "./ui-bits";

export type ParticipantWithModel = Participant & { models: Model | null };

function invalidateParticipation(qc: ReturnType<typeof useQueryClient>, castingId: string) {
  return Promise.all([
    qc.invalidateQueries({ queryKey: ["participants", castingId] }),
    qc.invalidateQueries({ queryKey: ["participants-all"] }),
    qc.invalidateQueries({ queryKey: ["castings"] }),
  ]);
}

export function ModelParticipation({ casting, participants }: { casting: Casting; participants: ParticipantWithModel[] }) {
  const participation = participants[0];
  if (!participation) return <ApplicationPanel casting={casting} />;
  return <ResponsePanel casting={casting} participation={participation} />;
}

function ApplicationPanel({ casting }: { casting: Casting }) {
  const qc = useQueryClient();
  const [availability, setAvailability] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const allowed = canApply(casting);

  async function apply(e: React.FormEvent) {
    e.preventDefault();
    if (!allowed) return;
    const error = validateApplication(availability, message);
    if (error) { toast.error(error); return; }
    setBusy(true);
    const { error: saveError } = await supabase.rpc("apply_to_casting", {
      _casting_id: casting.id, _availability: availability.trim(), _message: message.trim(),
    });
    setBusy(false);
    if (saveError) { toast.error(saveError.message); return; }
    toast.success("Inscrição enviada. A equipe da May Company vai avaliar sua participação.");
    await invalidateParticipation(qc, casting.id);
  }

  return (
    <section className="border border-border bg-card p-5 sm:p-6">
      <p className="eyebrow">Sua participação</p>
      <h2 className="mt-2 font-display text-3xl">Manifestar interesse neste casting</h2>
      <p className="mt-3 text-sm text-muted-foreground">Você pode se candidatar mesmo que seu cadastro ainda esteja em análise pela May Company. A inscrição neste casting não significa aprovação automática na agência.</p>
      {!allowed ? (
        <p className="mt-4 text-sm text-muted-foreground">As inscrições não estão abertas ou o prazo já terminou.</p>
      ) : (
        <form onSubmit={apply} className="mt-5 space-y-4" noValidate>
          <Field label="Disponibilidade *" hint="Informe datas, horários e eventuais restrições.">
            <Textarea value={availability} onChange={(e) => setAvailability(e.target.value)} rows={3} maxLength={500} placeholder="Ex.: disponível durante todo o dia do job e para fitting na véspera." required />
          </Field>
          <Field label="Mensagem para a equipe">
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={1000} placeholder="Inclua alguma informação relevante, se necessário." />
          </Field>
          <Button type="submit" disabled={busy}>{busy ? "Enviando inscrição…" : "Confirmar inscrição"}</Button>
        </form>
      )}
    </section>
  );
}

function ResponsePanel({ casting, participation }: { casting: Casting; participation: ParticipantWithModel }) {
  const qc = useQueryClient();
  const initial = ["disponivel", "indisponivel", "info_solicitada"].includes(participation.status) ? participation.status as ParticipationResponse : "disponivel";
  const [response, setResponse] = useState<ParticipationResponse>(initial);
  const [message, setMessage] = useState(participation.model_message ?? "");
  const [busy, setBusy] = useState(false);
  const respondable = RESPONDABLE.includes(participation.status);

  async function respond(e: React.FormEvent) {
    e.preventDefault();
    const error = validateParticipationResponse(participation.status, response, message);
    if (error) { toast.error(error); return; }
    setBusy(true);
    const { error: saveError } = await supabase.rpc("respond_participation", {
      _participation_id: participation.id, _response: response, _message: message.trim(),
    });
    setBusy(false);
    if (saveError) { toast.error(saveError.message); return; }
    toast.success("Disponibilidade atualizada e enviada à equipe.");
    await invalidateParticipation(qc, casting.id);
  }

  return (
    <section className="border border-border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="eyebrow">Sua participação</p><h2 className="mt-2 font-display text-3xl">Disponibilidade</h2></div>
        <Tag tone={statusTone(participation.status)}>{PARTICIPATION_STATUS[participation.status]}</Tag>
      </div>
      {participation.availability_note && <p className="mt-4 text-sm"><span className="text-muted-foreground">Disponibilidade informada: </span>{participation.availability_note}</p>}
      {respondable ? (
        <form onSubmit={respond} className="mt-5 space-y-4" noValidate>
          <Field label="Sua resposta">
            <select className={selectClass} value={response} onChange={(e) => setResponse(e.target.value as ParticipationResponse)}>
              <option value="disponivel">Estou disponível</option>
              <option value="indisponivel">Não estou disponível</option>
              <option value="info_solicitada">Preciso de mais informações</option>
            </select>
          </Field>
          <Field label="Detalhes da disponibilidade / mensagem" hint={response === "info_solicitada" ? "Descreva a dúvida para a equipe." : "Você pode atualizar sua resposta enquanto a equipe não definir a seleção."}>
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={1000} />
          </Field>
          <Button type="submit" disabled={busy}>{busy ? "Salvando resposta…" : "Salvar disponibilidade"}</Button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">A equipe já avançou com sua participação. Se algo mudou, entre em contato pelo canal habitual da agência.</p>
      )}
      {participation.model_message && !respondable && <p className="mt-4 whitespace-pre-line border-t border-border pt-4 text-sm">{participation.model_message}</p>}
    </section>
  );
}

export function StaffShortlist({ casting, participants }: { casting: Casting; participants: ParticipantWithModel[] }) {
  return (
    <section>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="eyebrow">Seleção</p><h2 className="mt-1 font-display text-3xl">Shortlist · {participants.length} participante(s)</h2></div>
        <Button variant="outline" disabled={participants.length === 0} onClick={() => downloadCastingCsv(casting.title, participants as CastingExportRow[])}><Download className="size-4" /> Exportar CSV</Button>
      </div>
      <div className="mb-8">
        <p className="eyebrow mb-3">Acompanhamento das inscrições</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="border border-border bg-card p-4"><p className="font-display text-3xl tabular-nums">{participants.filter((p) => p.source === "inscricao").length}</p><p className="mt-1 text-xs text-muted-foreground">Inscrições espontâneas</p></div>
          <div className="border border-border bg-card p-4"><p className="font-display text-3xl tabular-nums">{participants.filter((p) => p.source === "convite").length}</p><p className="mt-1 text-xs text-muted-foreground">Convites enviados</p></div>
          <div className="border border-border bg-card p-4"><p className="font-display text-3xl tabular-nums">{participants.filter((p) => ["disponivel", "confirmado", "contratado"].includes(p.status)).length}</p><p className="mt-1 text-xs text-muted-foreground">Disponíveis / confirmados</p></div>
          <div className="border border-border bg-card p-4"><p className="font-display text-3xl tabular-nums">{participants.filter((p) => ["convite_recebido", "aguardando_resposta", "inscrito", "info_solicitada"].includes(p.status)).length}</p><p className="mt-1 text-xs text-muted-foreground">Aguardando retorno</p></div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Modelos com cadastro pendente ou em ajustes também podem se candidatar. A equipe verá cada inscrição nesta lista e fará a avaliação do perfil separadamente. A origem identifica inscrições espontâneas e convites enviados pela agência.</p>
      </div>
      {participants.length === 0 ? <EmptyState title="Nenhuma participação ainda">Convide modelos na aba “Convidar” ou abra o casting para inscrições.</EmptyState> : (
        <div className="space-y-10">
          {SHORTLIST_GROUPS.map(([group, label]) => {
            const rows = participants.filter((p) => shortlistGroup(p.status) === group);
            return (
              <section key={group} aria-labelledby={`group-${group}`}>
                <h3 id={`group-${group}`} className="mb-3 flex items-center gap-2 font-display text-2xl">{label}<span className="font-sans text-xs text-muted-foreground">{rows.length}</span></h3>
                {rows.length === 0 ? <p className="border-y border-border py-4 text-sm text-muted-foreground">Nenhum modelo neste grupo.</p> : (
                  <div className="space-y-3">{rows.map((p) => <StaffParticipant key={p.id} castingId={casting.id} participation={p} />)}</div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}

function StaffParticipant({ castingId, participation: p }: { castingId: string; participation: ParticipantWithModel }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState(p.status);
  const [notes, setNotes] = useState(p.staff_notes ?? "");
  const [busy, setBusy] = useState(false);
  const m = p.models;
  const statuses = STAFF_PARTICIPATION_ACTIONS.includes(p.status as typeof STAFF_PARTICIPATION_ACTIONS[number])
    ? STAFF_PARTICIPATION_ACTIONS : [p.status, ...STAFF_PARTICIPATION_ACTIONS] as const;

  async function save() {
    if (notes.trim().length > 2000) { toast.error("As notas da equipe devem ter no máximo 2000 caracteres."); return; }
    setBusy(true);
    const { error } = await supabase.from("casting_participants").update({ status, staff_notes: notes.trim() || null }).eq("id", p.id);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Participação atualizada.");
    await invalidateParticipation(qc, castingId);
  }

  return (
    <article className="border border-border bg-card p-4">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="flex min-w-0 gap-3">
          <SignedImage path={m?.avatar_path} alt={m?.full_name ?? "Modelo"} className="size-16 shrink-0" />
          <div className="min-w-0">
            {m ? <Link to="/modelos/$id" params={{ id: m.id }} className="font-display text-2xl leading-tight hover:underline">{m.artistic_name || m.full_name}</Link> : <p>Modelo indisponível</p>}
            <p className="mt-1 text-xs text-muted-foreground">{m ? [m.city, m.state, m.height_cm ? `${m.height_cm} cm` : null, calcAge(m.birth_date) !== null ? `${calcAge(m.birth_date)} anos` : null].filter(Boolean).join(" · ") : "—"}</p>
            <div className="mt-2 flex flex-wrap gap-1"><Tag>{p.source === "convite" ? "Convite" : "Inscrição"}</Tag>{m?.categories.slice(0, 3).map((c) => <Tag key={c}>{categoryLabel(c)}</Tag>)}</div>
          </div>
        </div>
        <div className="space-y-2">
          <Field label="Status"><select className={selectClass} value={status} onChange={(e) => setStatus(e.target.value as Participant["status"])}>{statuses.map((s) => <option key={s} value={s}>{PARTICIPATION_STATUS[s]}</option>)}</select></Field>
          <Button size="sm" variant="outline" className="w-full" disabled={busy || (status === p.status && notes === (p.staff_notes ?? ""))} onClick={save}>{busy ? "Salvando…" : "Salvar alterações"}</Button>
        </div>
      </div>
      {(p.availability_note || p.model_message) && <div className="mt-4 grid gap-2 border-t border-border pt-3 text-xs sm:grid-cols-2">{p.availability_note && <p><b>Disponibilidade:</b> {p.availability_note}</p>}{p.model_message && <p><b>Mensagem:</b> {p.model_message}</p>}</div>}
      <Field label="Notas internas da equipe"><Textarea className="mt-2" rows={2} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Visíveis apenas para Admin e Booker." /></Field>
    </article>
  );
}

export function InviteCandidates({ casting, participants }: { casting: Casting; participants: ParticipantWithModel[] }) {
  const { data: models } = useSuspenseQuery(modelsQuery());
  const [search, setSearch] = useState("");
  const [onlyCompatible, setOnlyCompatible] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const participating = useMemo(() => new Set(participants.map((p) => p.model_id)), [participants]);
  const candidates = models.filter((m) => m.status === "aprovado" && !participating.has(m.id)
    && (!onlyCompatible || isCompatible(casting, m))
    && (!search || `${m.full_name} ${m.artistic_name ?? ""} ${m.city ?? ""}`.toLowerCase().includes(search.toLowerCase())));

  async function invite() {
    if (selected.length === 0) return;
    setBusy(true);
    const rows = selected.map((model_id) => ({ casting_id: casting.id, model_id, source: "convite", status: "convite_recebido" as const }));
    const { data, error } = await supabase.from("casting_participants").insert(rows).select("id");
    if (!error) await supabase.from("castings").update({ status: "convites_enviados" }).eq("id", casting.id).in("status", ["rascunho", "aberto"]);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(`${data?.length ?? 0} convite(s) enviado(s).`);
    setSelected([]); setOpen(false);
    await invalidateParticipation(qc, casting.id);
    await qc.invalidateQueries({ queryKey: ["casting", casting.id] });
  }

  return (
    <section>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="eyebrow">Casting privado ou seleção dirigida</p><h2 className="mt-1 font-display text-3xl">Convidar modelos aprovados</h2></div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button disabled={selected.length === 0}>Revisar {selected.length || ""} convite(s)</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle className="font-display text-3xl">Enviar convites</DialogTitle><DialogDescription>Os {selected.length} modelos receberão uma notificação e poderão informar ou atualizar a disponibilidade.</DialogDescription></DialogHeader>
            <Button onClick={invite} disabled={busy}>{busy ? "Enviando…" : "Confirmar envio"}</Button>
          </DialogContent>
        </Dialog>
      </div>
      <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative"><Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar por nome ou cidade" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyCompatible} onChange={(e) => setOnlyCompatible(e.target.checked)} /> Somente perfil compatível</label>
      </div>
      {candidates.length === 0 ? <EmptyState title="Nenhum modelo disponível para convite">Ajuste a busca, desligue o filtro de compatibilidade ou aprove novos cadastros.</EmptyState> : (
        <ul className="divide-y divide-border border-y border-border">
          {candidates.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <input type="checkbox" className="size-4 shrink-0" aria-label={`Selecionar ${m.artistic_name || m.full_name}`} checked={selected.includes(m.id)} onChange={(e) => setSelected((old) => e.target.checked ? [...old, m.id] : old.filter((id) => id !== m.id))} />
              <SignedImage path={m.avatar_path} alt={m.full_name} className="size-12 shrink-0" />
              <div className="min-w-0 flex-1"><p className="truncate font-medium">{m.artistic_name || m.full_name}</p><p className="truncate text-xs text-muted-foreground">{[m.city, m.state, m.height_cm ? `${m.height_cm} cm` : null].filter(Boolean).join(" · ")}</p></div>
              {!isCompatible(casting, m) && <Tag tone="warn">Fora do perfil</Tag>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function CastingShareLink({ casting }: { casting: Casting }) {
  const inviteUrl = (typeof window !== "undefined" ? window.location.origin : "https://mayagency.lovable.app") + "/auth?next=" + encodeURIComponent("/castings/" + casting.id);
  const inviteMessage = [
    "A May Company convida você para participar de um casting.",
    casting.title,
    casting.event_date ? "Data: " + casting.event_date.split("-").reverse().join("/") : null,
    casting.show_fee && casting.fee != null ? "Cachê: " + new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(casting.fee) : null,
    "Confira os detalhes e manifeste seu interesse pelo link:",
    inviteUrl,
  ].filter(Boolean).join("\n");

  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success("Link do convite copiado.");
    } catch {
      toast.error("Não foi possível copiar automaticamente. Selecione o link para copiar.");
    }
  }
  return (
    <div className="mb-8 min-w-0 border border-border bg-card p-4 sm:p-5">
      <p className="eyebrow">Convite externo</p>
      <h3 className="mt-2 font-display text-2xl">Compartilhar fora do site</h3>
      <p className="mt-2 text-sm text-muted-foreground">Compartilhe o acesso ao casting pelo WhatsApp. A pessoa poderá entrar ou criar uma conta para consultar a oportunidade.</p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Input className="min-w-0 sm:flex-1" readOnly value={inviteUrl} aria-label="Link público do convite" />
        <Button type="button" variant="outline" className="shrink-0" onClick={copyInviteLink}><Copy className="size-4" /> Copiar link</Button>
        <Button type="button" className="shrink-0" onClick={() => window.open("https://wa.me/?text=" + encodeURIComponent(inviteMessage), "_blank", "noopener,noreferrer")}><Share2 className="size-4" /> WhatsApp</Button>
      </div>
    </div>
  );
}
