/* eslint-disable @typescript-eslint/no-explicit-any -- finance_entries is created in the connected Supabase project and is not yet in generated client types. */
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Plus, CheckCircle2, Clock3, Wallet, TrendingDown, TrendingUp, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-session";
import { PageHeader, Restricted, Tag, EmptyState, Field, selectClass } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/financeiro")({
  head: () => ({ meta: [{ title: "Financeiro — MAY CASTING DESK" }, { name: "description", content: "Controle financeiro administrativo da May Company." }] }),
  component: FinancePage,
});

type Direction = "entrada" | "saida";
type Entry = {
  id: string; direction: Direction; category: string; description: string;
  counterparty: string | null; amount: number; due_date: string | null;
  settled_at: string | null; payment_method: string | null; reference: string | null;
  notes: string | null; created_at: string;
};
const CATEGORIES = ["Cliente / trabalho", "Comissão da agência", "Cachê de modelo", "Maquiagem", "Fotografia", "Estúdio", "Produção", "Transporte", "Alimentação", "Locação", "Impostos e taxas", "Marketing", "Equipamentos", "Outros"];
const money = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
const dateLabel = (v: string | null) => v ? new Date(v + "T12:00:00").toLocaleDateString("pt-BR") : "—";
const today = () => new Date().toISOString().slice(0, 10);
function FinancePage() {
  const session = useSession();
  if (session.role !== "admin") return <Restricted />;
  return <FinanceLedger />;
}
function FinanceLedger() {
  const qc = useQueryClient();
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["finance-entries"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("finance_entries").select("*").order("due_date", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data as Entry[];
    },
  });
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [direction, setDirection] = useState<Direction>("saida");
  const [category, setCategory] = useState("Outros");
  const [description, setDescription] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [settledAt, setSettledAt] = useState("");
  const [method, setMethod] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [filterDirection, setFilterDirection] = useState("todos");
  const [filterStatus, setFilterStatus] = useState("todos");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const statusOf = (e: Entry) => e.settled_at ? "pago" : e.due_date && e.due_date < today() ? "atrasado" : "pendente";
  const filtered = useMemo(() => data.filter((e) =>
    (filterDirection === "todos" || e.direction === filterDirection) &&
    (filterStatus === "todos" || statusOf(e) === filterStatus) &&
    (!search || [e.description, e.counterparty, e.category, e.reference].some(v => (v || "").toLowerCase().includes(search.toLowerCase())))
  ), [data, filterDirection, filterStatus, search]);
  const totals = useMemo(() => {
    const sum = (fn: (e: Entry) => boolean) => data.filter(fn).reduce((s, e) => s + Number(e.amount), 0);
    return {
      receivable: sum(e => e.direction === "entrada" && !e.settled_at),
      received: sum(e => e.direction === "entrada" && !!e.settled_at),
      payable: sum(e => e.direction === "saida" && !e.settled_at),
      paid: sum(e => e.direction === "saida" && !!e.settled_at),
      overdueIn: sum(e => e.direction === "entrada" && statusOf(e) === "atrasado"),
      overdueOut: sum(e => e.direction === "saida" && statusOf(e) === "atrasado"),
      balance: sum(e => e.direction === "entrada" && !!e.settled_at) - sum(e => e.direction === "saida" && !!e.settled_at),
    };
  }, [data]);

  function resetForm() {
    setEditing(null); setDirection("saida"); setCategory("Outros"); setDescription(""); setCounterparty("");
    setAmount(""); setDueDate(""); setSettledAt(""); setMethod(""); setReference(""); setNotes(""); setShowForm(false);
  }
  function startEdit(e: Entry) {
    setEditing(e); setDirection(e.direction); setCategory(e.category); setDescription(e.description);
    setCounterparty(e.counterparty || ""); setAmount(String(e.amount)); setDueDate(e.due_date || "");
    setSettledAt(e.settled_at || ""); setMethod(e.payment_method || ""); setReference(e.reference || "");
    setNotes(e.notes || ""); setShowForm(true);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(amount.replace(",", "."));
    if (!description.trim() || !Number.isFinite(numeric) || numeric <= 0) { toast.error("Informe uma descrição e um valor válido."); return; }
    setSaving(true);
    const payload = { direction, category, description: description.trim(), counterparty: counterparty.trim() || null, amount: numeric, due_date: dueDate || null, settled_at: settledAt || null, payment_method: method.trim() || null, reference: reference.trim() || null, notes: notes.trim() || null };
    const result = editing
      ? await (supabase as any).from("finance_entries").update(payload).eq("id", editing.id)
      : await (supabase as any).from("finance_entries").insert({ ...payload, created_by: (await supabase.auth.getUser()).data.user?.id });
    setSaving(false);
    if (result.error) { toast.error("Não foi possível salvar: " + result.error.message); return; }
    await qc.invalidateQueries({ queryKey: ["finance-entries"] });
    toast.success(editing ? "Lançamento atualizado." : "Lançamento cadastrado.");
    resetForm();
  }
  async function remove(e: Entry) {
    if (!window.confirm("Excluir este lançamento financeiro?")) return;
    const { error } = await (supabase as any).from("finance_entries").delete().eq("id", e.id);
    if (error) { toast.error(error.message); return; }
    await qc.invalidateQueries({ queryKey: ["finance-entries"] }); toast.success("Lançamento excluído.");
  }
  async function markSettled(e: Entry) {
    const { error } = await (supabase as any).from("finance_entries").update({ settled_at: e.settled_at ? null : today() }).eq("id", e.id);
    if (error) { toast.error(error.message); return; }
    await qc.invalidateQueries({ queryKey: ["finance-entries"] });
    toast.success(e.settled_at ? "Lançamento voltou para pendente." : "Pagamento/recebimento registrado.");
  }
  function exportCsv() {
    const rows = [["Tipo","Categoria","Descrição","Pessoa/Empresa","Valor","Vencimento","Situação","Data de pagamento/recebimento","Forma","Referência","Observações"], ...filtered.map(e => [e.direction,e.category,e.description,e.counterparty || "",String(e.amount),e.due_date || "",statusOf(e),e.settled_at || "",e.payment_method || "",e.reference || "",e.notes || ""])];
    const csv = "\uFEFF" + rows.map(row => row.map(v => '"' + String(v).replace(/"/g,'""') + '"').join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "may-financeiro.csv"; a.click(); URL.revokeObjectURL(url);
  }

  return <>
    <PageHeader eyebrow="Administração · Controle financeiro" title="Financeiro" description="Controle de tudo que a May Company tem a receber, pagar e já movimentou." >
      <Button onClick={() => { resetForm(); setShowForm(true); }}><Plus className="mr-2 size-4"/>Novo lançamento</Button>
    </PageHeader>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric title="A receber" value={money(totals.receivable)} hint={`Em atraso: ${money(totals.overdueIn)}`} icon={<TrendingUp className="size-4"/>}/>
      <Metric title="Recebido" value={money(totals.received)} hint="Entradas já confirmadas" icon={<Wallet className="size-4"/>}/>
      <Metric title="A pagar" value={money(totals.payable)} hint={`Em atraso: ${money(totals.overdueOut)}`} icon={<Clock3 className="size-4"/>}/>
      <Metric title="Pago" value={money(totals.paid)} hint="Despesas já quitadas" icon={<TrendingDown className="size-4"/>}/>
    </div>
    <div className="mt-4 border border-border p-4 flex flex-wrap items-center justify-between gap-3">
      <div><p className="eyebrow">Saldo realizado</p><p className="font-display text-3xl">{money(totals.balance)}</p><p className="text-xs text-muted-foreground">Total recebido menos total pago.</p></div>
      <Button variant="outline" onClick={exportCsv}><Download className="mr-2 size-4"/>Exportar CSV</Button>
    </div>
    {showForm && <form onSubmit={save} className="mt-6 space-y-4 border border-border p-4">
      <div className="flex items-center justify-between"><h2 className="font-display text-2xl">{editing ? "Editar lançamento" : "Novo lançamento"}</h2><Button type="button" variant="ghost" onClick={resetForm}>Fechar</Button></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Movimentação"><select className={selectClass} value={direction} onChange={e=>setDirection(e.target.value as Direction)}><option value="entrada">Entrada · a receber / recebido</option><option value="saida">Saída · a pagar / pago</option></select></Field>
        <Field label="Categoria"><select className={selectClass} value={category} onChange={e=>setCategory(e.target.value)}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></Field>
        <Field label="Valor (R$)"><Input inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0,00" required/></Field>
        <Field label="Descrição"><Input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Ex.: maquiagem campanha C&A" required/></Field>
        <Field label="Cliente / profissional / fornecedor"><Input value={counterparty} onChange={e=>setCounterparty(e.target.value)} placeholder="Nome da pessoa ou empresa"/></Field>
        <Field label="Trabalho / referência"><Input value={reference} onChange={e=>setReference(e.target.value)} placeholder="Casting, campanha ou projeto"/></Field>
        <Field label="Data de vencimento"><Input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></Field>
        <Field label="Data em que foi pago/recebido"><Input type="date" value={settledAt} onChange={e=>setSettledAt(e.target.value)}/></Field>
        <Field label="Forma de pagamento"><Input value={method} onChange={e=>setMethod(e.target.value)} placeholder="PIX, transferência, dinheiro..."/></Field>
      </div>
      <Field label="Observações"><Textarea rows={3} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Detalhes, parcelas, comprovante (referência), etc."/></Field>
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Salvar lançamento"}</Button><Button type="button" variant="outline" onClick={resetForm}>Cancelar</Button></div>
    </form>}
    <section className="mt-8 space-y-4">
      <div className="flex flex-wrap gap-3">
        <Input className="min-w-48 flex-1" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar descrição, pessoa, categoria..."/>
        <select className={selectClass} value={filterDirection} onChange={e=>setFilterDirection(e.target.value)}><option value="todos">Entradas e saídas</option><option value="entrada">Entradas</option><option value="saida">Saídas</option></select>
        <select className={selectClass} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}><option value="todos">Todas as situações</option><option value="pendente">Pendentes</option><option value="atrasado">Atrasadas</option><option value="pago">Pagas / recebidas</option></select>
      </div>
      {isLoading ? <p className="py-8 text-sm text-muted-foreground">Carregando lançamentos...</p> : error ? <p className="border border-destructive p-4 text-sm">Erro ao carregar financeiro: {(error as Error).message}</p> : filtered.length === 0 ? <EmptyState title="Nenhum lançamento encontrado">Cadastre uma entrada ou saída para começar o controle financeiro.</EmptyState> : (
        <div className="divide-y divide-border border-y border-border">
          {filtered.map(e => <article key={e.id} className="py-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><Tag tone={e.direction === "entrada" ? "ok" : "warn"}>{e.direction === "entrada" ? "ENTRADA" : "SAÍDA"}</Tag><Tag tone={statusOf(e)==="pago" ? "ok" : statusOf(e)==="atrasado" ? "danger" : "warn"}>{statusOf(e)==="pago" ? "PAGO / RECEBIDO" : statusOf(e)==="atrasado" ? "ATRASADO" : "PENDENTE"}</Tag></div>
                <h3 className="mt-2 font-medium">{e.description}</h3>
                <p className="text-sm text-muted-foreground">{e.category}{e.counterparty ? " · " + e.counterparty : ""}{e.reference ? " · " + e.reference : ""}</p>
                <p className="mt-1 text-xs text-muted-foreground">Vencimento: {dateLabel(e.due_date)} · {e.settled_at ? "Liquidado em " + dateLabel(e.settled_at) : "Sem baixa"}</p>
                {e.notes && <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{e.notes}</p>}
              </div>
              <div className="text-right"><p className="font-display text-2xl">{money(Number(e.amount))}</p><div className="mt-2 flex justify-end gap-1">
                <Button size="sm" variant="outline" onClick={()=>markSettled(e)}><CheckCircle2 className="mr-1 size-4"/>{e.settled_at ? "Reabrir" : e.direction==="entrada" ? "Recebido" : "Marcar pago"}</Button>
                <Button size="icon" variant="ghost" onClick={()=>startEdit(e)} aria-label="Editar"><Pencil className="size-4"/></Button>
                <Button size="icon" variant="ghost" onClick={()=>remove(e)} aria-label="Excluir"><Trash2 className="size-4"/></Button>
              </div></div>
            </div>
          </article>)}
        </div>
      )}
    </section>
  </>;
}
function Metric({title,value,hint,icon}:{title:string;value:string;hint:string;icon:React.ReactNode}) {
  return <div className="border border-border bg-card p-4"><div className="flex items-center justify-between text-muted-foreground"><p className="eyebrow">{title}</p>{icon}</div><p className="mt-3 font-display text-2xl sm:text-3xl">{value}</p><p className="mt-1 text-xs text-muted-foreground">{hint}</p></div>;
}
