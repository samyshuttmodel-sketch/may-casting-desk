import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-session";
import { mediaQuery, modelsQuery, signedUrlQuery } from "@/lib/queries";
import { MEDIA_KINDS } from "@/lib/constants";
import { expiryFromDateInput, isShareableMedia, portfolioBlockReason, portfolioUrl, shareState } from "@/lib/portfolio";
import { fmtDate } from "@/lib/model-utils";
import { PageHeader, Tag, EmptyState, Restricted, Field, selectClass } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/modelos/portfolios")({
  head: () => ({ meta: [{ title: "Portfólios privados — MAY CASTING DESK" }, { name: "description", content: "Links privados de portfólio de modelos." }] }),
  component: Page,
});

function Page() {
  const s = useSession();
  if (!s.isStaff) return <Restricted />;
  return <Portfolios />;
}

function Portfolios() {
  const { data: models } = useSuspenseQuery(modelsQuery());
  const approved = models.filter((m) => m.status === "aprovado");
  const [modelId, setModelId] = useState("");
  const model = approved.find((m) => m.id === modelId);
  return (
    <>
      <PageHeader eyebrow="Modelos" title="Portfólios privados" description="Escolha fotos e vídeos de um modelo aprovado e gere um link privado para o cliente." />
      <div className="max-w-md">
        <Field label="Modelo aprovado">
          <select aria-label="Modelo aprovado" className={selectClass} value={modelId} onChange={(e) => setModelId(e.target.value)}>
            <option value="">Selecione…</option>
            {approved.map((m) => <option key={m.id} value={m.id}>{m.artistic_name || m.full_name}</option>)}
          </select>
        </Field>
      </div>
      {approved.length === 0 && <div className="mt-8"><EmptyState title="Nenhum modelo aprovado">Aprove um cadastro para compartilhar portfólio.</EmptyState></div>}
      {model && <ModelPortfolio key={model.id} model={model} />}
    </>
  );
}

type ModelRow = Parameters<typeof portfolioBlockReason>[0] & { id: string };

function Thumb({ path, video }: { path: string; video: boolean }) {
  const { data } = useQuery(signedUrlQuery("model-media", path));
  if (!data) return <div className="aspect-[3/4] w-full animate-pulse bg-muted" />;
  return video ? <video src={data} preload="none" className="aspect-[3/4] w-full bg-muted object-cover" /> : <img src={data} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />;
}

function ModelPortfolio({ model }: { model: ModelRow }) {
  const qc = useQueryClient();
  const block = portfolioBlockReason(model);
  const { data: media = [] } = useQuery(mediaQuery(model.id));
  const shareable = media.filter(isShareableMedia);
  const [selected, setSelected] = useState<string[]>([]);
  const [expiry, setExpiry] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const sharesKey = ["portfolio-shares", model.id];
  const { data: shares = [], isLoading, error } = useQuery({
    queryKey: sharesKey,
    queryFn: async () => {
      const r = await supabase.from("model_portfolio_shares").select("id, created_at, expires_at, revoked_at").eq("model_id", model.id).order("created_at", { ascending: false });
      if (r.error) throw new Error(r.error.message);
      return r.data ?? [];
    },
  });

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function create() {
    if (block) return;
    if (selected.length === 0) { toast.error("Selecione ao menos uma mídia."); return; }
    const expiresAt = expiryFromDateInput(expiry);
    if (expiry && (!expiresAt || new Date(expiresAt).getTime() <= Date.now())) { toast.error("Escolha uma validade futura."); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke<{ token?: string; error?: string }>("manage-model-portfolio", {
        body: { action: "create", modelId: model.id, mediaIds: selected, expiresAt },
      });
      if (error || !data?.token) throw new Error(await errMsg(error, "Não foi possível criar o link."));
      setCreated(portfolioUrl(window.location.origin, data.token));
      setSelected([]);
      toast.success("Link criado. Copie agora: ele não será exibido novamente.");
      qc.invalidateQueries({ queryKey: sharesKey });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao criar link.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    if (!confirm("Revogar este link? O cliente perderá o acesso.")) return;
    const { error } = await supabase.functions.invoke("manage-model-portfolio", { body: { action: "revoke", shareId: id } });
    if (error) { toast.error(await errMsg(error, "Não foi possível revogar.")); return; }
    toast.success("Link revogado.");
    qc.invalidateQueries({ queryKey: sharesKey });
  }

  async function copy() {
    if (!created) return;
    try { await navigator.clipboard.writeText(created); toast.success("Link copiado."); } catch { toast.error("Não foi possível copiar; selecione o texto manualmente."); }
  }

  return (
    <div className="mt-10 space-y-10">
      {block && <div role="alert" className="border border-warning/50 bg-warning/10 px-4 py-3 text-sm">{block}</div>}

      <section>
        <p className="eyebrow mb-3">Mídias para o link · {selected.length} selecionada(s)</p>
        {shareable.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma foto ou vídeo compartilhável. Composite e PDFs nunca entram no portfólio.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
            {shareable.map((m) => {
              const on = selected.includes(m.id);
              return (
                <button key={m.id} type="button" disabled={!!block} aria-pressed={on} aria-label={`${MEDIA_KINDS[m.kind] ?? m.kind} ${on ? "selecionada" : ""}`} onClick={() => toggle(m.id)}
                  className={cn("relative block border-2 text-left disabled:opacity-50", on ? "border-primary" : "border-transparent")}>
                  <Thumb path={m.path} video={m.kind.startsWith("video")} />
                  {m.kind.startsWith("video") && <Play className="pointer-events-none absolute top-2 left-2 size-4 text-primary-foreground" />}
                  {on && <span className="absolute top-1 right-1"><Tag tone="ink">✓</Tag></span>}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section className="flex flex-wrap items-end gap-3">
        <div className="w-48"><Field label="Validade (opcional)"><Input type="date" aria-label="Validade" value={expiry} onChange={(e) => setExpiry(e.target.value)} /></Field></div>
        <Button onClick={create} disabled={busy || !!block || selected.length === 0}>{busy ? "Criando…" : "Criar link privado"}</Button>
      </section>

      {created && (
        <section className="space-y-2 border border-primary p-4">
          <p className="eyebrow">Link criado — copie agora, ele não será exibido novamente</p>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input readOnly value={created} aria-label="Link do portfólio" onFocus={(e) => e.currentTarget.select()} />
            <Button variant="outline" onClick={copy}><Copy className="size-4" /> Copiar</Button>
          </div>
        </section>
      )}

      <section>
        <p className="eyebrow mb-3">Links existentes</p>
        {isLoading ? <p className="text-sm text-muted-foreground">Carregando…</p> : error ? <p className="text-sm text-destructive">Não foi possível carregar os links.</p> : shares.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum link criado para este modelo.</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {shares.map((s) => {
              const st = shareState(s);
              return (
                <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:flex">
                  <span className="min-w-0 text-sm sm:flex-1">Criado em {fmtDate(s.created_at)} · {s.expires_at ? `válido até ${fmtDate(s.expires_at)}` : "sem validade"}</span>
                  <Tag tone={st === "ativo" ? "ok" : "bad"}>{st}</Tag>
                  {st === "ativo" && <Button size="sm" variant="ghost" onClick={() => revoke(s.id)}>Revogar</Button>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

async function errMsg(error: unknown, fallback: string) {
  const ctx = (error as { context?: Response } | null)?.context;
  if (ctx && typeof ctx.json === "function") {
    try { const b = (await ctx.json()) as { error?: string }; if (b.error) return b.error; } catch { /* ignore */ }
  }
  return fallback;
}
