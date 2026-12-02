import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSession } from "@/lib/use-session";
import { castingsQuery, allParticipantsQuery, type Casting } from "@/lib/queries";
import { CASTING_STATUS, PARTICIPATION_STATUS, jobTypeLabel } from "@/lib/constants";
import { fmtDate } from "@/lib/model-utils";
import { canApply } from "@/lib/review";
import { PageHeader, Tag, statusTone, EmptyState, selectClass, DemoTag } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/castings/")({
  head: () => ({ meta: [{ title: "Castings — MAY CASTING DESK" }, { name: "description", content: "Castings abertos e privados." }, { property: "og:title", content: "Castings" }, { property: "og:description", content: "Castings abertos e privados." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Castings,
});

function Row({ c, right }: { c: Casting; right?: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4">
      <Link to="/castings/$id" params={{ id: c.id }} className="min-w-0">
        <p className="truncate font-display text-2xl leading-tight hover:underline">{c.title}</p>
        <p className="truncate text-xs text-muted-foreground">
          {jobTypeLabel(c.job_type)} · {c.client ?? c.brand ?? "—"} · {c.city ?? "—"} · job {fmtDate(c.event_date)} · prazo {fmtDate(c.deadline)}
        </p>
      </Link>
      <div className="flex shrink-0 flex-wrap justify-end gap-1">{right}</div>
    </li>
  );
}

function Castings() {
  const s = useSession();
  const { data: castings } = useSuspenseQuery(castingsQuery());
  const { data: parts } = useSuspenseQuery(allParticipantsQuery());
  const [q, setQ] = useState("");
  const [st, setSt] = useState("");
  const [mode, setMode] = useState("");

  if (!s.isStaff) {
    const mine = new Map(parts.map((p) => [p.casting_id, p]));
    const open = castings.filter((c) => canApply(c) && !mine.has(c.id));
    const my = castings.filter((c) => mine.has(c.id));
    return (
      <>
        <PageHeader eyebrow="Castings" title="Oportunidades" description="Castings abertos para inscrição e convites que você recebeu." />
        <p className="eyebrow mb-2">Meus castings · {my.length}</p>
        {my.length === 0 ? <EmptyState title="Nenhuma participação ainda" /> : (
          <ul className="mb-12 divide-y divide-border border-y border-border">
            {my.map((c) => { const p = mine.get(c.id)!; return <Row key={c.id} c={c} right={<Tag tone={statusTone(p.status)}>{PARTICIPATION_STATUS[p.status]}</Tag>} />; })}
          </ul>
        )}
        <p className="eyebrow mt-10 mb-2">Abertos para inscrição · {open.length}</p>
        {open.length === 0 ? <EmptyState title="Nenhum casting aberto no momento">Seu cadastro precisa estar aprovado para ver castings abertos.</EmptyState> : (
          <ul className="divide-y divide-border border-y border-border">{open.map((c) => <Row key={c.id} c={c} right={<Tag tone="accent">Inscrever-se</Tag>} />)}</ul>
        )}
      </>
    );
  }

  const count = (id: string) => parts.filter((p) => p.casting_id === id).length;
  const list = castings.filter((c) =>
    (!q || `${c.title} ${c.client ?? ""} ${c.brand ?? ""}`.toLowerCase().includes(q.toLowerCase())) && (!st || c.status === st) && (!mode || c.mode === mode));
  return (
    <>
      <PageHeader eyebrow="Operação" title="Castings" description={`${list.length} de ${castings.length}`}>
        <Button asChild><Link to="/castings/novo">Novo casting</Link></Button>
      </PageHeader>
      <div className="mb-6 grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem_10rem]">
        <Input placeholder="Buscar por título, cliente ou marca" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={selectClass} value={st} onChange={(e) => setSt(e.target.value)}><option value="">Todos os status</option>{Object.entries(CASTING_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select className={selectClass} value={mode} onChange={(e) => setMode(e.target.value)}><option value="">Aberto e privado</option><option value="aberto">Abertos</option><option value="privado">Privados</option></select>
      </div>
      {list.length === 0 ? <EmptyState title={castings.length ? "Nenhum resultado" : "Nenhum casting criado"}>{castings.length ? "Ajuste os filtros." : "Crie o primeiro casting."}</EmptyState> : (
        <ul className="divide-y divide-border border-y border-border">
          {list.map((c) => (
            <Row key={c.id} c={c} right={<>
              <Tag>{c.mode === "aberto" ? "Aberto" : "Privado"}</Tag>
              <Tag tone={statusTone(c.status)}>{CASTING_STATUS[c.status]}</Tag>
              <Tag>{count(c.id)} modelos</Tag><DemoTag show={c.is_demo} />
            </>} />
          ))}
        </ul>
      )}
    </>
  );
}
