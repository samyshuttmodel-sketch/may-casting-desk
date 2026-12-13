import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { modelsQuery, castingsQuery, type Model, type Casting } from "@/lib/queries";
import { useSession } from "@/lib/use-session";
import { commission, brl } from "@/lib/model-utils";
import { PageHeader, Restricted, Field, selectClass } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/bookings/novo")({
  head: () => ({ meta: [{ property: "og:title", content: "Novo booking — May Company" }, { property: "og:description", content: "Registrar trabalho contratado." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Novo booking — May Company" }, { name: "description", content: "Registrar trabalho contratado." }] }),
  component: NewBooking,
});

function NewBooking() {
  const session = useSession();
  if (!session.isStaff) return <Restricted />;
  return <BookingForm />;
}

function BookingForm() {
  const session = useSession();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: models } = useSuspenseQuery(modelsQuery());
  const { data: castings } = useSuspenseQuery(castingsQuery());
  const approved = (models as Model[]).filter((m) => m.status === "aprovado");
  const [modelId, setModelId] = useState("");
  const [castingId, setCastingId] = useState("");
  const [project, setProject] = useState("");
  const [client, setClient] = useState("");
  const [brand, setBrand] = useState("");
  const [workDate, setWorkDate] = useState("");
  const [arrival, setArrival] = useState("");
  const [workTime, setWorkTime] = useState("");
  const [location, setLocation] = useState("");
  const [contact, setContact] = useState("");
  const [fee, setFee] = useState("0");
  const [pct, setPct] = useState("30");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentDue, setPaymentDue] = useState("");
  const [wardrobe, setWardrobe] = useState("");
  const [beauty, setBeauty] = useState("");
  const [production, setProduction] = useState("");
  const [transport, setTransport] = useState("");
  const [food, setFood] = useState("");
  const [briefing, setBriefing] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const amounts = useMemo(() => commission(Math.max(0, Number(fee) || 0), Math.min(100, Math.max(0, Number(pct) || 0))), [fee, pct]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!modelId) { toast.error("Selecione um modelo."); return; }
    if (!project.trim()) { toast.error("Informe o nome do projeto."); return; }
    const gross = Number(fee);
    const rate = Number(pct);
    if (!Number.isFinite(gross) || gross < 0 || !Number.isFinite(rate) || rate < 0 || rate > 100) { toast.error("Confira o cachê e o percentual de comissão."); return; }
    setSaving(true);
    const { data, error } = await supabase.from("bookings").insert({
      model_id: modelId, casting_id: castingId || null, project: project.trim(),
      client: client.trim() || null, brand: brand.trim() || null, work_date: workDate || null,
      arrival_time: arrival || null, work_time: workTime || null, location: location.trim() || null,
      contact: contact.trim() || null, fee: session.role === "admin" ? gross : 0, commission_pct: session.role === "admin" ? rate : 30,
      payment_method: session.role === "admin" ? paymentMethod.trim() || null : null, payment_due: session.role === "admin" ? paymentDue || null : null,
      wardrobe: wardrobe.trim() || null, beauty: beauty.trim() || null, production: production.trim() || null,
      transport: transport.trim() || null, food: food.trim() || null, briefing: briefing.trim() || null,
      notes: notes.trim() || null, created_by: session.userId, status: "pre_booking",
    }).select("id").single();
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    await qc.invalidateQueries({ queryKey: ["bookings"] });
    toast.success("Booking cadastrado.");
    navigate({ to: "/bookings/$id", params: { id: data.id } });
  }

  return (
    <>
      <PageHeader eyebrow="Operação · Novo registro" title="Novo booking" description="Registre os dados do trabalho e confira a divisão do cachê antes de salvar.">
        <Button asChild variant="outline"><Link to="/bookings">Voltar</Link></Button>
      </PageHeader>
      <form onSubmit={submit} className="space-y-8">
        <section className="space-y-4">
          <h2 className="font-display text-2xl">Projeto e modelo</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Modelo *"><select className={selectClass} value={modelId} onChange={(e) => setModelId(e.target.value)} required><option value="">Selecione um modelo aprovado</option>{approved.map((m) => <option key={m.id} value={m.id}>{m.artistic_name || m.full_name}</option>)}</select></Field>
            <Field label="Casting relacionado"><select className={selectClass} value={castingId} onChange={(e) => setCastingId(e.target.value)}><option value="">Sem casting vinculado</option>{(castings as Casting[]).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select></Field>
            <Field label="Nome do projeto *"><Input value={project} onChange={(e) => setProject(e.target.value)} required maxLength={180} placeholder="Ex.: Campanha de inverno" /></Field>
            <Field label="Cliente"><Input value={client} onChange={(e) => setClient(e.target.value)} maxLength={160} /></Field>
            <Field label="Marca"><Input value={brand} onChange={(e) => setBrand(e.target.value)} maxLength={160} /></Field>
            <Field label="Contato da produção"><Input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={180} /></Field>
          </div>
        </section>
        <section className="space-y-4">
          <h2 className="font-display text-2xl">Data e logística</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Data do trabalho"><Input type="date" value={workDate} onChange={(e) => setWorkDate(e.target.value)} /></Field>
            <Field label="Horário de chegada"><Input type="time" value={arrival} onChange={(e) => setArrival(e.target.value)} /></Field>
            <Field label="Horário do trabalho"><Input type="time" value={workTime} onChange={(e) => setWorkTime(e.target.value)} /></Field>
            <Field label="Local / endereço"><Input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={240} /></Field>
            <Field label="Transporte"><Input value={transport} onChange={(e) => setTransport(e.target.value)} maxLength={240} /></Field>
            <Field label="Alimentação"><Input value={food} onChange={(e) => setFood(e.target.value)} maxLength={240} /></Field>
          </div>
        </section>
        {session.role === "admin" && (
          <section className="space-y-4">
          <h2 className="font-display text-2xl">Cachê e comissão</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cachê bruto (R$)"><Input type="number" min="0" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} required /></Field>
            <Field label="Comissão da agência (%)" hint="Padrão da May Company: 30%. Ajustável por trabalho."><Input type="number" min="0" max="100" step="0.01" value={pct} onChange={(e) => setPct(e.target.value)} required /></Field>
            <Field label="Forma de pagamento"><Input value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} placeholder="Pix, transferência..." /></Field>
            <Field label="Previsão de pagamento"><Input type="date" value={paymentDue} onChange={(e) => setPaymentDue(e.target.value)} /></Field>
          </div>
          <div className="grid gap-3 border border-border p-4 sm:grid-cols-3">
            <div><p className="eyebrow">Cachê bruto</p><p className="mt-1 font-display text-2xl">{brl(Number(fee) || 0)}</p></div>
            <div><p className="eyebrow">Agência · {Number(pct) || 0}%</p><p className="mt-1 font-display text-2xl">{brl(amounts.agency)}</p></div>
            <div><p className="eyebrow">Líquido do modelo</p><p className="mt-1 font-display text-2xl">{brl(amounts.net)}</p></div>
          </div>
        </section>
        )}
        <section className="space-y-4">
          <h2 className="font-display text-2xl">Produção e instruções</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Figurino / roupa"><Input value={wardrobe} onChange={(e) => setWardrobe(e.target.value)} /></Field>
            <Field label="Beleza / cabelo e maquiagem"><Input value={beauty} onChange={(e) => setBeauty(e.target.value)} /></Field>
            <Field label="Produção"><Input value={production} onChange={(e) => setProduction(e.target.value)} /></Field>
            <Field label="Briefing"><Textarea value={briefing} onChange={(e) => setBriefing(e.target.value)} rows={4} /></Field>
            <div className="sm:col-span-2"><Field label="Observações internas"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} /></Field></div>
          </div>
        </section>
        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-5"><Button type="button" variant="outline" asChild><Link to="/bookings">Cancelar</Link></Button><Button type="submit" disabled={saving}>{saving ? "Salvando..." : "Criar booking"}</Button></div>
      </form>
    </>
  );
}
