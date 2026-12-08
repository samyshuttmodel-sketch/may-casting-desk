import { Suspense, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { castingQuery, participantsQuery, type Casting } from "@/lib/queries";
import { useSession } from "@/lib/use-session";
import { CASTING_STATUS, categoryLabel, jobTypeLabel } from "@/lib/constants";
import { brl, fmtDate } from "@/lib/model-utils";
import { CastingForm } from "@/components/app/casting-form";
import { CastingShareLink, InviteCandidates, ModelParticipation, StaffShortlist, type ParticipantWithModel } from "@/components/app/casting-participants";
import { EmptyState, PageHeader, Tag, statusTone } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/castings/$id")({
  head: () => ({ meta: [{ title: "Detalhe do casting — May Company" }, { name: "description", content: "Detalhes, inscrições, convites e shortlist do casting." }, { property: "og:title", content: "Detalhe do casting — May Company" }, { property: "og:description", content: "Detalhes, inscrições, convites e shortlist do casting." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: CastingPage,
});

function CastingPage() {
  const { id } = Route.useParams();
  const session = useSession();
  const { data } = useSuspenseQuery(castingQuery(id));
  const casting = data as Casting | null;
  const { data: participants } = useSuspenseQuery(participantsQuery(id));
  const [tab, setTab] = useState("shortlist");

  if (!casting) return <EmptyState title="Casting não encontrado"><Button asChild variant="link"><Link to="/castings">Voltar para castings</Link></Button></EmptyState>;
  const rows = participants as ParticipantWithModel[];

  return (
    <>
      <PageHeader eyebrow={`${casting.mode === "aberto" ? "Casting aberto" : "Casting privado"} · ${jobTypeLabel(casting.job_type)}`} title={casting.title}>
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={statusTone(casting.status)}>{CASTING_STATUS[casting.status]}</Tag>
          {session.isStaff && <DeleteCastingButton casting={casting} />}
        </div>
      </PageHeader>
      <div className="grid gap-10 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <CastingSummary casting={casting} staff={session.isStaff} />
        <main className="min-w-0">
          {session.isStaff ? (
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="mb-7 h-auto max-w-full flex-wrap">
                <TabsTrigger value="shortlist">Shortlist <span className="ml-1 text-xs">{rows.length}</span></TabsTrigger>
                <TabsTrigger value="convidar">Convidar modelos</TabsTrigger>
                <TabsTrigger value="editar">Editar casting</TabsTrigger>
              </TabsList>
              {tab === "convidar" && <CastingShareLink casting={casting} />}
              <TabsContent value="shortlist"><StaffShortlist casting={casting} participants={rows} /></TabsContent>
              <TabsContent value="convidar">
                <Suspense fallback={<p role="status" className="py-4 text-sm text-muted-foreground">Carregando modelos…</p>}>
                  <InviteCandidates casting={casting} participants={rows} />
                </Suspense>
              </TabsContent>
              <TabsContent value="editar"><CastingForm casting={casting} onSaved={() => setTab("shortlist")} /></TabsContent>
            </Tabs>
          ) : <ModelParticipation casting={casting} participants={rows} />}
        </main>
      </div>
    </>
  );
}

function DeleteCastingButton({ casting }: { casting: Casting }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);

  async function removeCasting() {
    setBusy(true);
    const { error } = await supabase.from("castings").delete().eq("id", casting.id);
    setBusy(false);
    if (error) {
      toast.error(`Não foi possível excluir o casting: ${error.message}`);
      return;
    }
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["castings"] }),
      qc.invalidateQueries({ queryKey: ["participants-all"] }),
      qc.removeQueries({ queryKey: ["casting", casting.id] }),
      qc.removeQueries({ queryKey: ["participants", casting.id] }),
    ]);
    toast.success("Casting excluído.");
    navigate({ to: "/castings", replace: true });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive" size="sm">
          <Trash2 className="size-4" /> Excluir casting
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir este casting?</AlertDialogTitle>
          <AlertDialogDescription>
            Você está prestes a excluir “{casting.title}”. As participações e notificações vinculadas serão removidas.
            Bookings existentes serão preservados, mas deixarão de estar vinculados a este casting. Esta ação não pode ser desfeita.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={(event) => {
              event.preventDefault();
              void removeCasting();
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {busy ? "Excluindo…" : "Sim, excluir casting"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CastingSummary({ casting: c, staff }: { casting: Casting; staff: boolean }) {
  const row = (label: string, value: ReactNode) => <div className="border-b border-border py-2.5 text-sm"><p className="eyebrow mb-1">{label}</p><div className="break-words">{value || "—"}</div></div>;
  return (
    <aside className="min-w-0">
      {c.description && <p className="mb-5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{c.description}</p>}
      {row("Cliente / marca", [c.client, c.brand].filter(Boolean).join(" · "))}
      {staff && row("Produtora", c.producer)}
      {row("Data do job", <>{fmtDate(c.event_date)}{c.event_time ? ` · ${c.event_time}` : ""}</>)}
      {row("Prazo de inscrição", fmtDate(c.deadline))}
      {row("Local", [c.city, c.location].filter(Boolean).join(" · "))}
      {(staff || c.show_fee) && row("Cachê", brl(c.fee))}
      {row("Pagamento", c.payment_method)}
      {row("Perfil desejado", <>
        {c.gender_req && <p>{c.gender_req}</p>}
        {(c.age_min != null || c.age_max != null) && <p>Idade: {c.age_min ?? "—"} a {c.age_max ?? "—"} anos</p>}
        {(c.height_min != null || c.height_max != null) && <p>Altura: {c.height_min ?? "—"} a {c.height_max ?? "—"} cm</p>}
        {c.dress_size && <p>Manequim: {c.dress_size}</p>}
        {c.desired_profile && <p className="mt-2 whitespace-pre-line text-muted-foreground">{c.desired_profile}</p>}
      </>)}
      {c.categories.length > 0 && <div className="mt-4 flex flex-wrap gap-1">{c.categories.map((category) => <Tag key={category}>{categoryLabel(category)}</Tag>)}</div>}
      {staff && c.notes && <div className="mt-6 border border-warning/40 bg-warning/5 p-4"><p className="eyebrow mb-2">Notas internas</p><p className="whitespace-pre-line text-xs">{c.notes}</p></div>}
    </aside>
  );
}
