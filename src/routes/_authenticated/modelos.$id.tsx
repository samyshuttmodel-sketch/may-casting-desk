import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-session";
import { modelQuery, mediaQuery, allParticipantsQuery, type Model } from "@/lib/queries";
import { MODEL_STATUS, PARTICIPATION_STATUS, categoryLabel } from "@/lib/constants";
import { calcAge, isMinor, fmtDate, profileCompleteness } from "@/lib/model-utils";
import { validateReview, type ReviewAction } from "@/lib/review";
import { PageHeader, Tag, statusTone, SignedImage, Restricted, EmptyState, DemoTag } from "@/components/app/ui-bits";
import { ModelForm } from "@/components/app/model-form";
import { MediaManager, DocumentManager } from "@/components/app/media-docs";
import { InviteDialog } from "@/components/app/invite-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/modelos/$id")({
  head: () => ({ meta: [{ title: "Ficha do modelo — MAY CASTING DESK" }, { name: "description", content: "Ficha, materiais e revisão do modelo." }, { property: "og:title", content: "Ficha do modelo" }, { property: "og:description", content: "Ficha, materiais e revisão do modelo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const s = useSession();
  if (!s.isStaff) return <Restricted />;
  return <Ficha />;
}

function Ficha() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(modelQuery(id));
  const m = data as Model | null;
  const { data: media } = useSuspenseQuery(mediaQuery(id));
  const { data: parts } = useSuspenseQuery(allParticipantsQuery());
  if (!m) return <EmptyState title="Modelo não encontrado"><Link to="/modelos" className="underline">Voltar ao banco</Link></EmptyState>;
  const age = calcAge(m.birth_date);
  const comp = profileCompleteness(m, media.map((x) => x.kind), media.filter((x) => x.kind === "polaroid").map((x) => x.path));
  const history = parts.filter((p) => p.model_id === m.id);
  const row = (l: string, v: React.ReactNode) => (
    <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-2 border-b border-border py-2 text-sm"><span className="text-muted-foreground">{l}</span><span className="min-w-0 break-words">{v ?? "—"}</span></div>
  );
  return (
    <>
      <PageHeader eyebrow="Ficha do modelo" title={m.artistic_name || m.full_name} description={`${comp.pct}% do perfil completo`}>
        <Tag tone={statusTone(m.status)}>{MODEL_STATUS[m.status]}</Tag>
        {m.pending_review && <Tag tone="warn">Alteração p/ revisar</Tag>}
        {isMinor(m.birth_date) && <Tag tone="bad">Menor de idade</Tag>}
        <DemoTag show={m.is_demo} />
        {m.status === "aprovado" && <InviteDialog modelIds={[m.id]} trigger={<Button size="sm">Convidar para casting</Button>} />}
      </PageHeader>
      <div className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="space-y-6">
          <SignedImage path={m.avatar_path} alt={m.full_name} className="aspect-[3/4] w-full" />
          <ReviewPanel model={m} polaroidPaths={media.filter((x) => x.kind === "polaroid").map((x) => x.path)} onDeleted={() => navigate({ to: "/modelos/" })} />
        </aside>
        <Tabs defaultValue="dados">
          <TabsList className="mb-6 flex-wrap">
            <TabsTrigger value="dados">Dados</TabsTrigger>
            <TabsTrigger value="materiais">Materiais</TabsTrigger>
            <TabsTrigger value="documentos">Documentos</TabsTrigger>
            <TabsTrigger value="historico">Castings</TabsTrigger>
            <TabsTrigger value="editar">Editar</TabsTrigger>
          </TabsList>
          <TabsContent value="dados">
            <div className="grid gap-x-10 md:grid-cols-2">
              <div>
                {row("Nome", m.full_name)}{row("Idade", age !== null ? `${age} anos (${fmtDate(m.birth_date)})` : null)}
                {row("Gênero", m.gender)}{row("Cidade", m.city ? `${m.city}${m.state ? "/" + m.state : ""}` : null)}
                {row("Instagram", m.instagram)}{row("WhatsApp", m.whatsapp)}{row("Disponibilidade", m.availability)}
                {row("Categorias", m.categories.map(categoryLabel).join(", ") || null)}
              </div>
              <div>
                {row("Altura", m.height_cm && `${m.height_cm} cm`)}{row("Busto", m.bust_cm && `${m.bust_cm} cm`)}
                {row("Cintura", m.waist_cm && `${m.waist_cm} cm`)}{row("Quadril", m.hips_cm && `${m.hips_cm} cm`)}
                {row("Manequim", m.dress_size)}{row("Calçado", m.shoe_size)}
                {row("Consentimento LGPD", m.data_consent ? "Sim" : "Não")}
                {isMinor(m.birth_date) && <>{row("Responsável", m.guardian_name && `${m.guardian_name} (${m.guardian_relation ?? "—"})`)}{row("Tel. responsável", m.guardian_phone)}{row("Consentimento", m.guardian_consent ? `Sim, em ${fmtDate(m.guardian_consent_at)}` : "Não")}</>}
              </div>
            </div>
            {m.bio && <p className="mt-6 max-w-2xl text-sm whitespace-pre-line">{m.bio}</p>}
            {comp.missingMedia.length > 0 && <p className="mt-4 text-xs text-muted-foreground">Materiais faltando: {comp.missingMedia.join(", ")}</p>}
          </TabsContent>
          <TabsContent value="materiais"><MediaManager modelId={m.id} /></TabsContent>
          <TabsContent value="documentos"><DocumentManager modelId={m.id} staff /></TabsContent>
          <TabsContent value="historico">
            {history.length === 0 ? <EmptyState title="Sem participações" /> : (
              <ul className="divide-y divide-border border-y border-border">
                {history.map((p) => (
                  <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm">
                    <Link to="/castings/$id" params={{ id: p.casting_id }} className="truncate hover:underline">{p.castings?.title ?? "Casting"}</Link>
                    <Tag tone={statusTone(p.status)}>{PARTICIPATION_STATUS[p.status]}</Tag>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="editar"><ModelForm model={m} mode="staff" onSaved={() => undefined} /></TabsContent>
        </Tabs>
      </div>
    </>
  );
}

function ReviewPanel({ model: m, polaroidPaths, onDeleted }: { model: Model; polaroidPaths: string[]; onDeleted: () => void }) {
  const qc = useQueryClient();
  const [notes, setNotes] = useState(m.review_notes ?? "");
  const [minorOk, setMinorOk] = useState(m.minor_reviewed);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const minor = isMinor(m.birth_date);

  async function act(action: ReviewAction) {
    if (action === "aprovado") {
      const requiredSlots = ["front-face", "full-body", "half-body", "smiling"];
      const missing = requiredSlots.filter((slot) => !polaroidPaths.some((path) => path.includes(`/polaroid/${slot}-`)));
      if (missing.length) {
        toast.error("Para aprovar, envie as quatro polaroids obrigatórias: rosto de frente, corpo inteiro, meio corpo e rosto sorrindo.");
        return;
      }
    }
    const err = validateReview(action, notes, m, minorOk);
    if (err) { toast.error(err); return; }
    setBusy(true);
    const { error } = await supabase.from("models").update({
      status: action, review_notes: notes.trim() || null, pending_review: false, minor_reviewed: minor ? minorOk : m.minor_reviewed,
    }).eq("id", m.id);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(action === "aprovado" ? "Cadastro aprovado." : action === "reprovado" ? "Cadastro reprovado." : "Ajustes solicitados ao modelo.");
    qc.invalidateQueries({ queryKey: ["model", m.id] });
    qc.invalidateQueries({ queryKey: ["models"] });
  }

  async function removeModel() {
    setDeleting(true);
    const { error } = await supabase.from("models").delete().eq("id", m.id);
    setDeleting(false);
    if (error) {
      toast.error("Não foi possível excluir o cadastro. Verifique os vínculos e registros relacionados: " + error.message);
      return;
    }
    toast.success("Cadastro removido da agência.");
    await qc.invalidateQueries({ queryKey: ["models"] });
    onDeleted();
  }

  return (
    <div className="space-y-3 border border-border p-4">
      <p className="eyebrow">Revisão do cadastro</p>
      {m.pending_review && <p className="text-xs text-muted-foreground">O modelo alterou medidas, categorias ou foto após a aprovação. Revise e aprove novamente.</p>}
      <Textarea placeholder="Observações / motivo / ajustes (o modelo vê este texto)" value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} rows={4} />
      {minor && (
        <label className="flex items-start gap-2 text-xs">
          <input type="checkbox" checked={minorOk} onChange={(e) => setMinorOk(e.target.checked)} className="mt-0.5" />
          Conferi a documentação e a autorização do responsável legal.
        </label>
      )}
      <div className="grid gap-2">
        <Button disabled={busy} onClick={() => act("aprovado")}>Aprovar</Button>
        <Button disabled={busy} variant="outline" onClick={() => act("ajustes")}>Solicitar ajustes</Button>
        <Button disabled={busy} variant="ghost" className="text-destructive" onClick={() => act("reprovado")}>Reprovar</Button>
      </div>
      <div className="border-t border-border pt-3">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" className="w-full border-destructive text-destructive hover:bg-destructive/10">Excluir modelo da agência</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir este modelo?</AlertDialogTitle>
              <AlertDialogDescription>Esta ação tentará remover permanentemente o cadastro de {m.artistic_name || m.full_name}. Só confirme se deseja excluir o registro. Se houver vínculos que impeçam a exclusão, o sistema exibirá o erro e manterá o cadastro.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
              <AlertDialogAction disabled={deleting} onClick={(e) => { e.preventDefault(); void removeModel(); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{deleting ? "Excluindo…" : "Confirmar exclusão"}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
