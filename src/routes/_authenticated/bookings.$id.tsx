import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { bookingQuery, type Booking } from "@/lib/queries";
import { useSession } from "@/lib/use-session";
import { BOOKING_STATUS } from "@/lib/constants";
import { brl, fmtDate } from "@/lib/model-utils";
import { EmptyState, PageHeader, Tag, statusTone, Restricted, Field, selectClass } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/bookings/$id")({
  head: () => ({ meta: [{ property: "og:title", content: "Booking — May Company" }, { property: "og:description", content: "Detalhes do trabalho." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Booking — May Company" }, { name: "description", content: "Detalhes do trabalho." }] }),
  component: BookingDetail,
});

type BookingDetailRow = Booking & { models: { full_name: string; artistic_name: string | null; whatsapp: string | null } | null };

function BookingDetail() {
  const { id } = Route.useParams();
  const session = useSession();
  const { data } = useSuspenseQuery(bookingQuery(id));
  const booking = data as BookingDetailRow | null;
  const [status, setStatus] = useState(booking?.status ?? "pre_booking");
  const [notes, setNotes] = useState(booking?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  if (!booking) return <EmptyState title="Booking não encontrado"><Button asChild variant="link"><Link to="/bookings">Voltar para bookings</Link></Button></EmptyState>;
  const modelName = booking.models?.artistic_name || booking.models?.full_name || "Modelo";

  async function save() {
    if (!session.isStaff) return;
    setSaving(true);
    const { error } = await supabase.from("bookings").update({ status, notes: notes.trim() || null }).eq("id", id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    await Promise.all([qc.invalidateQueries({ queryKey: ["booking", id] }), qc.invalidateQueries({ queryKey: ["bookings"] })]);
    toast.success("Booking atualizado.");
  }

  const row = (label: string, value: string | null | undefined) => value ? <div className="border-b border-border py-3"><p className="eyebrow mb-1">{label}</p><p className="whitespace-pre-line text-sm">{value}</p></div> : null;

  return (
    <>
      <PageHeader eyebrow={session.isStaff ? "Operação · Booking" : "Sua agenda · Trabalho"} title={booking.project}>
        <Tag tone={statusTone(booking.status)}>{BOOKING_STATUS[booking.status] ?? booking.status}</Tag>
        {session.isStaff && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructive" size="sm">
                <Trash2 className="mr-2 size-4" /> Excluir booking
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir este booking?</AlertDialogTitle>
                <AlertDialogDescription>
                  O booking “{booking.project}” de {modelName} será excluído permanentemente. Esta ação não pode ser desfeita.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={async (event) => {
                    event.preventDefault();
                    const { error } = await supabase.from("bookings").delete().eq("id", id);
                    if (error) {
                      toast.error(`Não foi possível excluir o booking: ${error.message}`);
                      return;
                    }
                    await Promise.all([
                      qc.invalidateQueries({ queryKey: ["bookings"] }),
                      qc.removeQueries({ queryKey: ["booking", id] }),
                    ]);
                    toast.success("Booking excluído.");
                    navigate({ to: "/bookings", replace: true });
                  }}
                >
                  Sim, excluir booking
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
        <Button asChild variant="outline"><Link to="/bookings"><ArrowLeft className="mr-2 size-4" /> Voltar</Link></Button>
      </PageHeader>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <main className="min-w-0 space-y-8">
          <section>
            <h2 className="mb-3 font-display text-2xl">Informações do trabalho</h2>
            <div className="grid gap-x-6 sm:grid-cols-2">
              {session.isStaff && row("Modelo", modelName)}
              {row("Cliente", booking.client)}
              {row("Marca", booking.brand)}
              {row("Data", fmtDate(booking.work_date))}
              {row("Horário de chegada", booking.arrival_time)}
              {row("Horário do trabalho", booking.work_time)}
              {row("Local", booking.location)}
              {session.isStaff && row("Contato da produção", booking.contact)}
              {row("Transporte", booking.transport)}
              {row("Alimentação", booking.food)}
              {row("Figurino / roupa", booking.wardrobe)}
              {row("Beleza", booking.beauty)}
              {row("Produção", booking.production)}
            </div>
          </section>
          <section>
            <h2 className="mb-3 font-display text-2xl">Briefing e orientações</h2>
            {booking.briefing ? <p className="whitespace-pre-line border border-border p-4 text-sm leading-relaxed">{booking.briefing}</p> : <p className="text-sm text-muted-foreground">Nenhuma instrução adicionada.</p>}
          </section>
        </main>
        <aside className="space-y-5">
          {session.role === "admin" && <section className="border border-border p-4">
            <h2 className="font-display text-xl">Financeiro</h2>
            <div className="mt-4 space-y-3">
              <div><p className="eyebrow">Cachê bruto</p><p className="font-display text-2xl">{brl(booking.fee)}</p></div>
              <div><p className="eyebrow">Comissão da agência · {booking.commission_pct}%</p><p className="text-lg">{brl(booking.agency_amount)}</p></div>
              <div><p className="eyebrow">Líquido do modelo</p><p className="font-display text-2xl">{brl(booking.model_net)}</p></div>
            </div>
            {row("Forma de pagamento", booking.payment_method)}
            {row("Previsão de pagamento", fmtDate(booking.payment_due))}
          </section>}
          {session.role === "model" && <section className="border border-border p-4">
            <h2 className="font-display text-xl">Seu cachê</h2>
            <div className="mt-4"><p className="eyebrow">Valor líquido</p><p className="font-display text-3xl">{brl(booking.model_net)}</p></div>
          </section>}
          {session.isStaff && <section className="space-y-4 border border-border p-4">
            <h2 className="font-display text-xl">Atualizar booking</h2>
            <Field label="Status"><select className={selectClass} value={status} onChange={(e) => setStatus(e.target.value as Booking["status"])}>{Object.entries(BOOKING_STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
            <Field label="Observações internas"><Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
            <Button className="w-full" onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar alterações"}</Button>
          </section>}
        </aside>
      </div>
    </>
  );
}
