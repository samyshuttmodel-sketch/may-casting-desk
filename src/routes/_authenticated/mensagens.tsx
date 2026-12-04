import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Copy, MessageSquareText, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { templatesQuery } from "@/lib/queries";
import { useSession } from "@/lib/use-session";
import { EmptyState, Field, PageHeader, Restricted, Tag } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/mensagens")({
  head: () => ({ meta: [{ property: "og:title", content: "Mensagens — MAY CASTING DESK" }, { property: "og:description", content: "Biblioteca de mensagens da May Company" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Mensagens — MAY CASTING DESK" }, { name: "description", content: "Biblioteca de mensagens da May Company" }] }),
  component: Messages,
});

type Template = { id: string; kind: string; title: string; body: string; created_at: string };
const kinds = [
  { value: "convite", label: "Convite" }, { value: "confirmacao", label: "Confirmação" },
  { value: "selecao", label: "Seleção" }, { value: "reserva", label: "Reserva" },
  { value: "reprovacao", label: "Retorno" }, { value: "instrucoes", label: "Instruções" },
  { value: "lembrete", label: "Lembrete" }, { value: "documentos", label: "Documentos" },
  { value: "geral", label: "Geral" },
];

function Messages() {
  const session = useSession();
  const { data } = useSuspenseQuery(templatesQuery());
  const qc = useQueryClient();
  const templates = data as Template[];
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("todos");
  const [editing, setEditing] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [formKind, setFormKind] = useState("geral");
  const [saving, setSaving] = useState(false);
  const filtered = useMemo(() => templates.filter((t) =>
    (kind === "todos" || t.kind === kind) &&
    (t.title.toLowerCase().includes(search.toLowerCase()) || t.body.toLowerCase().includes(search.toLowerCase()))
  ), [templates, kind, search]);

  if (!session.isStaff) return <Restricted />;
  function resetForm() { setEditing(null); setFormOpen(false); setTitle(""); setBody(""); setFormKind("geral"); }
  function startEdit(t: Template) { setEditing(t.id); setFormOpen(true); setTitle(t.title); setBody(t.body); setFormKind(t.kind); }
  async function save() {
    if (!title.trim() || !body.trim()) { toast.error("Preencha o título e o texto da mensagem."); return; }
    setSaving(true);
    const payload = { title: title.trim(), body: body.trim(), kind: formKind };
    const result = editing
      ? await supabase.from("message_templates").update(payload).eq("id", editing)
      : await supabase.from("message_templates").insert(payload);
    setSaving(false);
    if (result.error) { toast.error(result.error.message); return; }
    await qc.invalidateQueries({ queryKey: ["templates"] });
    toast.success(editing ? "Modelo atualizado." : "Modelo criado.");
    resetForm();
  }
  async function remove(t: Template) {
    if (!window.confirm(`Excluir o modelo "${t.title}"?`)) return;
    const { error } = await supabase.from("message_templates").delete().eq("id", t.id);
    if (error) { toast.error(error.message); return; }
    await qc.invalidateQueries({ queryKey: ["templates"] });
    toast.success("Modelo excluído.");
  }
  async function copy(t: Template) {
    try { await navigator.clipboard.writeText(t.body); toast.success("Texto copiado. Personalize os campos entre chaves antes de enviar."); }
    catch { toast.error("Não foi possível copiar automaticamente neste navegador."); }
  }

  return <>
    <PageHeader eyebrow="Comunicação da agência" title="Mensagens" description="Organize, edite e copie textos padronizados para enviar aos modelos.">
      <Button onClick={() => { resetForm(); setFormOpen(true); }}><Plus className="size-4" /> Nova mensagem</Button>
    </PageHeader>
    <div className="mb-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_13rem]">
      <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por título ou conteúdo..." className="pl-9" /></div>
      <select value={kind} onChange={(e) => setKind(e.target.value)} className="h-9 w-full border border-input bg-background px-3 text-sm">
        <option value="todos">Todas as categorias</option>{kinds.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
      </select>
    </div>
    {formOpen && <section className="mb-8 border border-border bg-card p-4 sm:p-6">
      <div className="mb-5 flex items-center justify-between"><h2 className="font-display text-2xl">{editing ? "Editar mensagem" : "Nova mensagem"}</h2><Button variant="ghost" size="icon" onClick={resetForm} aria-label="Fechar formulário"><X /></Button></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Título"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Convite para trabalho" maxLength={100} /></Field>
        <Field label="Categoria"><select value={formKind} onChange={(e) => setFormKind(e.target.value)} className="h-9 w-full border border-input bg-background px-3 text-sm">{kinds.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}</select></Field>
        <div className="sm:col-span-2"><Field label="Texto da mensagem" hint="Use campos como {nome} e {casting} como lembretes para personalizar antes do envio."><Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} maxLength={5000} placeholder="Digite o texto que será usado pela equipe..." /></Field></div>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={resetForm}>Cancelar</Button><Button onClick={save} disabled={saving}>{saving ? "Salvando..." : editing ? "Salvar alterações" : "Criar mensagem"}</Button></div>
    </section>}
    <div className="mb-4 flex items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{filtered.length} de {templates.length} modelos</p><Tag tone="accent">Biblioteca da equipe</Tag></div>
    {filtered.length === 0 ? <EmptyState title="Nenhuma mensagem encontrada">Ajuste a busca ou crie um novo modelo de mensagem.</EmptyState> :
      <div className="grid gap-3 lg:grid-cols-2">{filtered.map((t) => <article key={t.id} className="flex min-w-0 flex-col border border-border bg-card p-4 sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-display text-xl leading-tight">{t.title}</p><p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{kinds.find((k) => k.value === t.kind)?.label ?? t.kind}</p></div><MessageSquareText className="size-5 shrink-0 text-muted-foreground" /></div>
        <p className="mb-5 flex-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{t.body}</p>
        <div className="flex flex-wrap gap-2 border-t border-border pt-3"><Button size="sm" onClick={() => copy(t)}><Copy className="size-3.5" /> Copiar texto</Button><Button size="sm" variant="outline" onClick={() => startEdit(t)}><Pencil className="size-3.5" /> Editar</Button><Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => remove(t)}><Trash2 className="size-3.5" /> Excluir</Button></div>
      </article>)}</div>}
  </>;
}
