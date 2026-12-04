import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Heart, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-session";
import { allDocsQuery, favoritesQuery, modelsQuery } from "@/lib/queries";
import { MODEL_CATEGORIES, MODEL_STATUS, UF, categoryLabel } from "@/lib/constants";
import { calcAge, isMinor } from "@/lib/model-utils";
import { PageHeader, Tag, statusTone, EmptyState, SignedImage, Restricted, selectClass, DemoTag } from "@/components/app/ui-bits";
import { InviteDialog } from "@/components/app/invite-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const KEYS = ["q", "cat", "status", "city", "uf", "ageMin", "ageMax", "hMin", "hMax", "dress", "shoe", "avail", "docs", "gender", "fav", "waistMax", "hipsMax"] as const;
type Search = Partial<Record<(typeof KEYS)[number], string>>;

export const Route = createFileRoute("/_authenticated/modelos/")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    for (const k of KEYS) { const v = s[k]; if (v !== undefined && v !== "") out[k] = String(v); }
    return out;
  },
  head: () => ({ meta: [{ title: "Banco de modelos — MAY CASTING DESK" }, { name: "description", content: "Busca e seleção de modelos." }, { property: "og:title", content: "Banco de modelos" }, { property: "og:description", content: "Busca e seleção de modelos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Modelos,
});

function Modelos() {
  const s = useSession();
  if (!s.isStaff) return <Restricted />;
  return <Gallery />;
}

function Gallery() {
  const s = useSession();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/modelos/" });
  const { data: models } = useSuspenseQuery(modelsQuery());
  const { data: favs } = useSuspenseQuery(favoritesQuery(s.userId));
  const { data: docs } = useSuspenseQuery(allDocsQuery());
  const qc = useQueryClient();
  const [sel, setSel] = useState<string[]>([]);
  const setF = (k: keyof Search, v: string) => navigate({ search: (p: Search) => ({ ...p, [k]: v || undefined }), replace: true });
  const num = (v?: string) => (v ? Number(v) : null);

  const list = useMemo(() => models.filter((m) => {
    const age = calcAge(m.birth_date);
    const q = search.q?.toLowerCase();
    if (q && !`${m.full_name} ${m.artistic_name ?? ""}`.toLowerCase().includes(q)) return false;
    if (search.cat && !m.categories.includes(search.cat)) return false;
    if (search.status && m.status !== search.status) return false;
    if (search.city && !(m.city ?? "").toLowerCase().includes(search.city.toLowerCase())) return false;
    if (search.uf && m.state !== search.uf) return false;
    if (search.gender && m.gender !== search.gender) return false;
    if (search.avail && m.availability !== search.avail) return false;
    if (search.dress && m.dress_size !== search.dress) return false;
    if (search.shoe && m.shoe_size !== search.shoe) return false;
    const am = num(search.ageMin), aM = num(search.ageMax), hm = num(search.hMin), hM = num(search.hMax), wM = num(search.waistMax), qM = num(search.hipsMax);
    if (am !== null && (age === null || age < am)) return false;
    if (aM !== null && (age === null || age > aM)) return false;
    if (hm !== null && (m.height_cm ?? 0) < hm) return false;
    if (hM !== null && (m.height_cm ?? 999) > hM) return false;
    if (wM !== null && (m.waist_cm ?? 999) > wM) return false;
    if (qM !== null && (m.hips_cm ?? 999) > qM) return false;
    if (search.fav && !favs.includes(m.id)) return false;
    if (search.docs) {
      const d = docs.filter((x) => x.model_id === m.id);
      const ok = ["rg", "cpf"].every((k) => d.some((x) => x.kind === k && x.status === "aprovado"));
      if (search.docs === "ok" && !ok) return false;
      if (search.docs === "pendente" && ok) return false;
    }
    return true;
  }), [models, search, favs, docs]);

  async function toggleFav(id: string) {
    const on = favs.includes(id);
    const { error } = on
      ? await supabase.from("model_favorites").delete().eq("user_id", s.userId).eq("model_id", id)
      : await supabase.from("model_favorites").insert({ user_id: s.userId, model_id: id });
    if (error) toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["favorites", s.userId] });
  }

  return (
    <>
      <PageHeader eyebrow="Banco" title="Modelos" description={`${list.length} de ${models.length} perfis`}>
        <Button asChild variant="outline"><Link to="/modelos/portfolios">Portfólios privados</Link></Button>
        <Button asChild><Link to="/modelos/novo">Novo modelo</Link></Button>
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        <Input className="col-span-2" placeholder="Buscar por nome" defaultValue={search.q ?? ""} onChange={(e) => setF("q", e.target.value)} />
        <select className={selectClass} value={search.status ?? ""} onChange={(e) => setF("status", e.target.value)}>
          <option value="">Status</option>{Object.entries(MODEL_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select className={selectClass} value={search.cat ?? ""} onChange={(e) => setF("cat", e.target.value)}>
          <option value="">Categoria</option>{MODEL_CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <Input placeholder="Cidade" defaultValue={search.city ?? ""} onChange={(e) => setF("city", e.target.value)} />
        <select className={selectClass} value={search.uf ?? ""} onChange={(e) => setF("uf", e.target.value)}><option value="">UF</option>{UF.map((u) => <option key={u}>{u}</option>)}</select>
        <select className={selectClass} value={search.gender ?? ""} onChange={(e) => setF("gender", e.target.value)}>
          <option value="">Gênero</option><option value="feminino">Feminino</option><option value="masculino">Masculino</option><option value="nao_binario">Não binário</option>
        </select>
        <select className={selectClass} value={search.avail ?? ""} onChange={(e) => setF("avail", e.target.value)}>
          <option value="">Disponibilidade</option><option value="disponivel">Disponível</option><option value="parcial">Parcial</option><option value="indisponivel">Indisponível</option>
        </select>
        <Input inputMode="numeric" placeholder="Idade mín." defaultValue={search.ageMin ?? ""} onChange={(e) => setF("ageMin", e.target.value)} />
        <Input inputMode="numeric" placeholder="Idade máx." defaultValue={search.ageMax ?? ""} onChange={(e) => setF("ageMax", e.target.value)} />
        <Input inputMode="numeric" placeholder="Altura mín." defaultValue={search.hMin ?? ""} onChange={(e) => setF("hMin", e.target.value)} />
        <Input inputMode="numeric" placeholder="Altura máx." defaultValue={search.hMax ?? ""} onChange={(e) => setF("hMax", e.target.value)} />
        <Input placeholder="Manequim" defaultValue={search.dress ?? ""} onChange={(e) => setF("dress", e.target.value)} />
        <Input placeholder="Calçado" defaultValue={search.shoe ?? ""} onChange={(e) => setF("shoe", e.target.value)} />
        <Input inputMode="numeric" placeholder="Cintura máx." defaultValue={search.waistMax ?? ""} onChange={(e) => setF("waistMax", e.target.value)} />
        <Input inputMode="numeric" placeholder="Quadril máx." defaultValue={search.hipsMax ?? ""} onChange={(e) => setF("hipsMax", e.target.value)} />
        <select className={selectClass} value={search.docs ?? ""} onChange={(e) => setF("docs", e.target.value)}>
          <option value="">Documentação</option><option value="ok">RG e CPF aprovados</option><option value="pendente">Com pendências</option>
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!search.fav} onChange={(e) => setF("fav", e.target.checked ? "1" : "")} /> Só favoritos</label>
        <Button variant="ghost" onClick={() => navigate({ search: {}, replace: true })}>Limpar filtros</Button>
      </div>

      {sel.length > 0 && (
        <div className="sticky top-14 z-20 mb-6 flex flex-wrap items-center gap-2 border border-primary bg-background p-3">
          <span className="mr-auto text-sm">{sel.length} selecionado(s)</span>
          <Button size="sm" variant="outline" disabled={sel.length < 2} onClick={() => navigate({ to: "/modelos/comparar", search: { ids: sel.slice(0, 4).join(",") } })}>Comparar (até 4)</Button>
          <InviteDialog modelIds={sel} trigger={<Button size="sm">Convidar para casting</Button>} />
          <Button size="sm" variant="ghost" onClick={() => setSel([])}>Limpar</Button>
        </div>
      )}

      {list.length === 0 ? (
        <EmptyState title={models.length === 0 ? "Nenhum modelo cadastrado" : "Nenhum resultado"}>
          {models.length === 0 ? "Os cadastros feitos pelos modelos aparecem aqui como pendentes de aprovação." : "Ajuste os filtros."}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {list.map((m) => {
            const age = calcAge(m.birth_date);
            const picked = sel.includes(m.id);
            return (
              <article key={m.id} className="group relative">
                <Link to="/modelos/$id" params={{ id: m.id }} className="block">
                  <SignedImage path={m.avatar_path} alt={m.artistic_name || m.full_name} className="aspect-[3/4] w-full" />
                </Link>
                <button onClick={() => setSel((p) => (picked ? p.filter((x) => x !== m.id) : [...p, m.id]))} aria-label="Selecionar"
                  className={cn("absolute top-2 left-2 flex size-6 items-center justify-center border", picked ? "border-primary bg-primary text-primary-foreground" : "border-background bg-background/80")}>
                  {picked && <Check className="size-4" />}
                </button>
                <button onClick={() => toggleFav(m.id)} aria-label="Favorito" className="absolute top-2 right-2 bg-background/80 p-1">
                  <Heart className={cn("size-4", favs.includes(m.id) && "fill-accent text-accent")} />
                </button>
                <div className="mt-2 space-y-1">
                  <p className="font-display text-xl leading-tight">{m.artistic_name || m.full_name}</p>
                  <p className="text-xs text-muted-foreground">{age !== null ? `${age} anos` : "—"} · {m.height_cm ? `${m.height_cm} cm` : "—"} · {m.city ?? "—"}{m.state ? `/${m.state}` : ""}</p>
                  <p className="truncate text-xs text-muted-foreground">{m.categories.map(categoryLabel).join(", ")}</p>
                  <div className="flex flex-wrap gap-1">
                    <Tag tone={statusTone(m.status)}>{MODEL_STATUS[m.status]}</Tag>
                    {isMinor(m.birth_date) && <Tag tone="bad">Menor</Tag>}
                    <DemoTag show={m.is_demo} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
