import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { useSession } from "@/lib/use-session";
import {
  allDocsQuery, allParticipantsQuery, bookingsQuery, castingsQuery, docsQuery, mediaQuery, modelsQuery, myModelQuery, notificationsQuery,
  type Model,
} from "@/lib/queries";
import { BOOKING_STATUS, DOC_KINDS, MEDIA_KINDS, MODEL_STATUS, PARTICIPATION_STATUS } from "@/lib/constants";
import { calcAge, fmtDate, isMinor, profileCompleteness, brl } from "@/lib/model-utils";
import { isCompatible } from "@/lib/compat";
import { PageHeader, Tag, statusTone, EmptyState } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/painel")({
  head: () => ({ meta: [{ title: "Painel — MAY CASTING DESK" }, { name: "description", content: "Visão geral do dia." }, { property: "og:title", content: "Painel — MAY CASTING DESK" }, { property: "og:description", content: "Visão geral do dia." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Painel,
});

function Painel() {
  const s = useSession();
  return s.isStaff ? <StaffDashboard /> : <ModelDashboard />;
}

const today = () => new Date().toISOString().slice(0, 10);
const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

function Metric({ label, value, to }: { label: string; value: number; to: string }) {
  return (
    <Link to={to} className="group border border-border bg-card p-5 transition-colors hover:border-foreground">
      <p className="eyebrow">{label}</p>
      <p className="mt-3 font-display text-5xl leading-none">{value}</p>
    </Link>
  );
}

function StaffDashboard() {
  const { data: models } = useSuspenseQuery(modelsQuery());
  const { data: castings } = useSuspenseQuery(castingsQuery());
  const { data: parts } = useSuspenseQuery(allParticipantsQuery());
  const { data: bookings } = useSuspenseQuery(bookingsQuery());
  const { data: docs } = useSuspenseQuery(allDocsQuery());

  const pendingModels = models.filter((m) => m.status === "pendente");
  const reviewModels = models.filter((m) => m.pending_review);
  const minors = models.filter((m) => isMinor(m.birth_date) && !m.minor_reviewed && m.status !== "reprovado");
  const activeCastings = castings.filter((c) => !["rascunho", "finalizado", "cancelado"].includes(c.status));
  const pendingApps = parts.filter((p) => p.status === "inscrito");
  const unanswered = parts.filter((p) => ["convite_recebido", "aguardando_resposta"].includes(p.status));
  const infoReq = parts.filter((p) => p.status === "info_solicitada");
  const confirmed = bookings.filter((b) => ["confirmado", "em_andamento"].includes(b.status));
  const pendingDocs = docs.filter((d) => d.status === "pendente");
  const closingDeadlines = castings.filter((c) => c.deadline && c.deadline >= today() && c.deadline <= inDays(3) && !["finalizado", "cancelado"].includes(c.status));
  const soonBookings = bookings.filter((b) => b.work_date && b.work_date >= today() && b.work_date <= inDays(7) && ["pre_booking", "aguardando_confirmacao"].includes(b.status));
  const toPay = bookings.filter((b) => b.status === "aguardando_pagamento");

  const tasks: { key: string; text: ReactNode; to: string; params?: Record<string, string> }[] = [
    ...pendingModels.map((m) => ({ key: "pm" + m.id, text: <>Aprovar cadastro de <b>{m.artistic_name || m.full_name}</b></>, to: "/modelos/$id", params: { id: m.id } })),
    ...reviewModels.map((m) => ({ key: "rv" + m.id, text: <>Revisar alteração de perfil de <b>{m.artistic_name || m.full_name}</b></>, to: "/modelos/$id", params: { id: m.id } })),
    ...minors.map((m) => ({ key: "mn" + m.id, text: <>Revisar autorizações de menor: <b>{m.artistic_name || m.full_name}</b></>, to: "/modelos/$id", params: { id: m.id } })),
    ...soonBookings.map((b) => ({ key: "bk" + b.id, text: <>Confirmar booking <b>{b.project}</b> em {fmtDate(b.work_date)}</>, to: "/bookings/$id", params: { id: b.id } })),
    ...closingDeadlines.map((c) => ({ key: "dl" + c.id, text: <>Prazo de inscrição de <b>{c.title}</b> termina {fmtDate(c.deadline)}</>, to: "/castings/$id", params: { id: c.id } })),
    ...infoReq.map((p) => ({ key: "if" + p.id, text: <>Modelo pediu informações em <b>{p.castings?.title}</b></>, to: "/castings/$id", params: { id: p.casting_id } })),
    ...(pendingApps.length ? [{ key: "apps", text: <><b>{pendingApps.length}</b> inscrições aguardando avaliação</>, to: "/castings" }] : []),
    ...(pendingDocs.length ? [{ key: "docs", text: <><b>{pendingDocs.length}</b> documentos aguardando revisão</>, to: "/modelos" }] : []),
    ...toPay.map((b) => ({ key: "py" + b.id, text: <>Pagamento pendente: <b>{b.project}</b> ({brl(b.model_net)})</>, to: "/bookings/$id", params: { id: b.id } })),
  ];

  return (
    <>
      <PageHeader eyebrow={new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })} title="Painel do Booker" />
      <div className="mb-10 flex flex-wrap gap-2">
        <Button asChild><Link to="/castings/novo">Novo casting</Link></Button>
        <Button asChild variant="outline"><Link to="/modelos/novo">Novo modelo</Link></Button>
        <Button asChild variant="outline"><Link to="/modelos">Selecionar modelos</Link></Button>
        <Button asChild variant="outline"><Link to="/bookings/novo">Criar booking</Link></Button>
        <Button asChild variant="outline"><Link to="/notificacoes">Pendências</Link></Button>
        <Button asChild variant="outline"><Link to="/mensagens">Mensagens</Link></Button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Total de modelos" value={models.length} to="/modelos" />
        <Metric label="Aprovados" value={models.filter((m) => m.status === "aprovado").length} to="/modelos" />
        <Metric label="Cadastros pendentes" value={pendingModels.length} to="/modelos" />
        <Metric label="Castings ativos" value={activeCastings.length} to="/castings" />
        <Metric label="Inscrições pendentes" value={pendingApps.length} to="/castings" />
        <Metric label="Convites sem resposta" value={unanswered.length} to="/castings" />
        <Metric label="Bookings confirmados" value={confirmed.length} to="/bookings" />
        <Metric label="Documentos pendentes" value={pendingDocs.length} to="/modelos" />
      </div>
      <section className="mt-12">
        <h2 className="mb-4 text-3xl">O que precisa da minha atenção hoje</h2>
        {tasks.length === 0 ? (
          <EmptyState title="Tudo em dia">Nenhuma pendência no momento.</EmptyState>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {tasks.slice(0, 30).map((t) => (
              <li key={t.key}>
                <Link to={t.to} params={t.params as never} className="flex items-center justify-between gap-4 py-3 text-sm hover:text-accent">
                  <span className="min-w-0">{t.text}</span><ArrowUpRight className="size-4 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function ModelDashboard() {
  const s = useSession();
  const { data: model } = useSuspenseQuery(myModelQuery(s.userId));
  if (!model)
    return (
      <>
        <PageHeader eyebrow="Bem-vindo(a)" title="Complete seu cadastro" description="Para participar de castings, envie seus dados, medidas e materiais. A equipe da May Company vai revisar seu perfil." />
        <Button asChild size="lg"><Link to="/perfil">Começar cadastro</Link></Button>
      </>
    );
  return <ModelHome model={model} />;
}

function ModelHome({ model }: { model: Model }) {
  const s = useSession();
  const { data: media } = useSuspenseQuery(mediaQuery(model.id));
  const { data: docs } = useSuspenseQuery(docsQuery(model.id));
  const { data: castings } = useSuspenseQuery(castingsQuery());
  const { data: parts } = useSuspenseQuery(allParticipantsQuery());
  const { data: bookings } = useSuspenseQuery(bookingsQuery());
  const { data: notifs } = useSuspenseQuery(notificationsQuery(s.userId));
  const comp = profileCompleteness(model, media.map((m) => m.kind));
  const age = calcAge(model.birth_date);
  const needed = ["rg", "cpf", ...(age !== null && age < 18 ? ["autorizacao", "alvara"] : [])];
  const missingDocs = needed.filter((k) => !docs.some((d) => d.kind === k && d.status !== "reprovado"));
  const myParts = parts.filter((p) => p.model_id === model.id);
  const partIds = new Set(myParts.map((p) => p.casting_id));
  const open = castings.filter((c) => c.mode === "aberto" && !partIds.has(c.id) && isCompatible(c, model) && (!c.deadline || c.deadline >= today()));
  const upcoming = bookings.filter((b) => b.work_date && b.work_date >= today() && b.status !== "cancelado");

  return (
    <>
      <PageHeader eyebrow="Minha área" title={model.artistic_name || model.full_name}>
        <Tag tone={statusTone(model.status)}>{MODEL_STATUS[model.status]}</Tag>
        {model.pending_review && <Tag tone="warn">Alterações em revisão</Tag>}
      </PageHeader>
      {model.status === "ajustes" && model.review_notes && (
        <div className="mb-8 border border-warning/60 bg-warning/10 p-4 text-sm"><b>Ajustes solicitados:</b> {model.review_notes} <Link to="/perfil" className="underline">Atualizar perfil</Link></div>
      )}
      {model.status === "reprovado" && <div className="mb-8 border border-destructive/40 p-4 text-sm">Seu cadastro não foi aprovado neste momento. {model.review_notes}</div>}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="border border-border bg-card p-5">
          <p className="eyebrow">Completude do perfil</p>
          <p className="mt-2 font-display text-5xl">{comp.pct}%</p>
          <Progress value={comp.pct} className="mt-3 h-1" />
          <Link to="/perfil" className="mt-3 inline-block text-xs underline">Atualizar perfil</Link>
        </div>
        <div className="border border-border bg-card p-5">
          <p className="eyebrow">Materiais faltantes</p>
          {comp.missingMedia.length === 0 ? <p className="mt-2 text-sm">Tudo enviado.</p> : <ul className="mt-2 space-y-1 text-sm">{comp.missingMedia.map((k) => <li key={k}>— {MEDIA_KINDS[k]}</li>)}</ul>}
        </div>
        <div className="border border-border bg-card p-5">
          <p className="eyebrow">Documentação pendente</p>
          {missingDocs.length === 0 ? <p className="mt-2 text-sm">Nenhuma pendência.</p> : <ul className="mt-2 space-y-1 text-sm">{missingDocs.map((k) => <li key={k}>— {DOC_KINDS[k]}</li>)}</ul>}
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-3xl">Convites e participações</h2>
          {myParts.length === 0 ? <EmptyState title="Nada por aqui ainda" /> : (
            <ul className="divide-y divide-border border-y border-border">
              {myParts.map((p) => (
                <li key={p.id}><Link to="/castings/$id" params={{ id: p.casting_id }} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-accent">
                  <span className="min-w-0 truncate">{p.castings?.title} <span className="text-muted-foreground">· {fmtDate(p.castings?.event_date)}</span></span>
                  <Tag tone={statusTone(p.status)}>{PARTICIPATION_STATUS[p.status]}</Tag>
                </Link></li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-4 text-3xl">Castings abertos para você</h2>
          {model.status !== "aprovado" ? <EmptyState title="Disponível após aprovação">Assim que seu cadastro for aprovado você verá as oportunidades compatíveis.</EmptyState> :
            open.length === 0 ? <EmptyState title="Sem castings compatíveis agora" /> : (
            <ul className="divide-y divide-border border-y border-border">
              {open.map((c) => (
                <li key={c.id}><Link to="/castings/$id" params={{ id: c.id }} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-accent">
                  <span className="min-w-0 truncate">{c.title}</span><span className="shrink-0 text-muted-foreground">até {fmtDate(c.deadline)}</span>
                </Link></li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-4 text-3xl">Próximos trabalhos</h2>
          {upcoming.length === 0 ? <EmptyState title="Nenhum trabalho agendado" /> : (
            <ul className="divide-y divide-border border-y border-border">
              {upcoming.map((b) => (
                <li key={b.id}><Link to="/bookings/$id" params={{ id: b.id }} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-accent">
                  <span className="min-w-0 truncate">{b.project} · {fmtDate(b.work_date)}</span><Tag tone={statusTone(b.status)}>{BOOKING_STATUS[b.status]}</Tag>
                </Link></li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 className="mb-4 text-3xl">Notificações</h2>
          {notifs.length === 0 ? <EmptyState title="Sem notificações" /> : (
            <ul className="space-y-3">{notifs.slice(0, 5).map((n) => <li key={n.id} className="text-sm"><b>{n.title}</b><br /><span className="text-muted-foreground">{n.body}</span></li>)}</ul>
          )}
          <Link to="/notificacoes" className="mt-3 inline-block text-xs underline">Ver todas</Link>
        </section>
      </div>
    </>
  );
}
