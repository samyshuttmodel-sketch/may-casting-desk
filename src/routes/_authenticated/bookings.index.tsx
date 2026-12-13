import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { bookingsQuery, type Booking } from "@/lib/queries";
import { useSession } from "@/lib/use-session";
import { BOOKING_STATUS } from "@/lib/constants";
import { brl, fmtDate } from "@/lib/model-utils";
import { EmptyState, PageHeader, Tag, statusTone, selectClass } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/bookings/")({
  head: () => ({ meta: [{ property: "og:title", content: "Bookings — May Company" }, { property: "og:description", content: "Gestão de trabalhos e bookings da May Company." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Bookings — May Company" }, { name: "description", content: "Gestão de trabalhos e bookings da May Company." }] }),
  component: BookingsPage,
});

type BookingRow = Booking & { models: { full_name: string; artistic_name: string | null } | null };

function BookingsPage() {
  const session = useSession();
  const { data } = useSuspenseQuery(bookingsQuery());
  const rows = data as BookingRow[];
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("todos");
  const [period, setPeriod] = useState("todos");

  const filtered = useMemo(() => rows.filter((b) => {
    const name = b.models?.artistic_name || b.models?.full_name || "";
    const term = query.trim().toLocaleLowerCase("pt-BR");
    if (term && ![b.project, b.client, b.brand, name].some((v) => (v ?? "").toLocaleLowerCase("pt-BR").includes(term))) return false;
    if (status !== "todos" && b.status !== status) return false;
    if (period === "futuros" && b.work_date && b.work_date < new Date().toISOString().slice(0, 10)) return false;
    if (period === "passados" && (!b.work_date || b.work_date >= new Date().toISOString().slice(0, 10))) return false;
    return true;
  }), [rows, query, status, period]);

  const totalFee = session.role === "admin" ? filtered.reduce((sum, b) => sum + Number(b.fee || 0), 0) : 0;
  const pending = filtered.filter((b) => ["aguardando_confirmacao", "aguardando_pagamento"].includes(b.status)).length;

  return (
    <>
      <PageHeader eyebrow={session.role === "admin" ? "Operação · Financeiro" : session.isStaff ? "Operação · Bookings" : "Sua agenda"} title={session.isStaff ? "Bookings" : "Meus trabalhos"} description={session.role === "admin" ? "Acompanhe contratações, datas, cachês e pagamentos." : session.isStaff ? "Acompanhe contratações, datas e instruções de produção." : "Consulte seus trabalhos confirmados e as instruções de cada produção."}>
        {session.isStaff && <Button asChild><Link to="/bookings/novo"><Plus className="mr-2 size-4" /> Novo booking</Link></Button>}
      </PageHeader>

      {session.isStaff && (
        <div className={`mb-7 grid gap-3 ${session.role === "admin" ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          <div className="border border-border p-4"><p className="eyebrow">Bookings encontrados</p><p className="mt-2 font-display text-3xl">{filtered.length}</p></div>
          <div className="border border-border p-4"><p className="eyebrow">Em aberto</p><p className="mt-2 font-display text-3xl">{pending}</p></div>
          {session.role === "admin" && <div className="border border-border p-4"><p className="eyebrow">Cachê bruto listado</p><p className="mt-2 font-display text-3xl">{brl(totalFee)}</p></div>}
        </div>
      )}

      <div className="mb-6 grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar projeto, cliente ou modelo" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <select className={selectClass} value={status} onChange={(e) => setStatus(e.target.value)}><option value="todos">Todos os status</option>{Object.entries(BOOKING_STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        <select className={selectClass} value={period} onChange={(e) => setPeriod(e.target.value)}><option value="todos">Todas as datas</option><option value="futuros">Próximos trabalhos</option><option value="passados">Trabalhos anteriores</option></select>
      </div>

      {filtered.length === 0 ? <EmptyState title={rows.length === 0 ? "Nenhum booking cadastrado" : "Nenhum resultado encontrado"}>{rows.length === 0 ? (session.isStaff ? "Crie o primeiro booking para registrar um trabalho contratado." : "Quando a agência registrar seus trabalhos, eles aparecerão aqui.") : "Altere os filtros para visualizar outros trabalhos."}</EmptyState> : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const name = b.models?.artistic_name || b.models?.full_name || "Modelo";
            return <Link key={b.id} to="/bookings/$id" params={{ id: b.id }} className="grid gap-3 border border-border p-4 transition-colors hover:border-foreground/50 sm:grid-cols-[minmax(0,1fr)_10rem_10rem] sm:items-center">
              <div className="min-w-0"><p className="font-display text-xl">{b.project}</p><p className="mt-1 truncate text-sm text-muted-foreground">{session.isStaff ? name : [b.brand, b.client].filter(Boolean).join(" · ") || "Trabalho da May Company"}</p><p className="mt-1 text-xs text-muted-foreground">{[b.brand, b.client].filter(Boolean).join(" · ")}</p></div>
              <div><p className="eyebrow">Data do trabalho</p><p className="mt-1 text-sm">{fmtDate(b.work_date)}</p>{b.arrival_time && <p className="text-xs text-muted-foreground">Chegada {b.arrival_time}</p>}</div>
              <div className="flex items-center justify-between gap-2 sm:block sm:text-right"><Tag tone={statusTone(b.status)}>{BOOKING_STATUS[b.status] ?? b.status}</Tag>{session.role === "admin" ? <p className="mt-2 text-sm font-medium">{brl(b.fee)}</p> : session.role === "model" ? <p className="mt-2 text-sm font-medium">{brl(b.model_net ?? 0)}</p> : null}</div>
            </Link>;
          })}
        </div>
      )}
    </>
  );
}
