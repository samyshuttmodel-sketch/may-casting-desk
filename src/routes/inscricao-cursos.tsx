import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, selectClass } from "@/components/app/ui-bits";

export const Route = createFileRoute("/inscricao-cursos")({
  head: () => ({ meta: [{ title: "Inscrição nos cursos — May Company" }, { name: "description", content: "Inscreva-se nos cursos de formação da May Company." }] }),
  component: CourseEnrollment,
});

function getAge(date: string) {
  if (!date) return null;
  const birth = new Date(date + "T12:00:00");
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
  return age;
}

function CourseEnrollment() {
  const [track, setTrack] = useState<"kids_teens" | "adults">("kids_teens");
  const [fullName, setFullName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("");
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [dataConsent, setDataConsent] = useState(false);
  const [availability, setAvailability] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const age = getAge(birthDate);
  const minor = age !== null && age < 18;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (website.trim()) return;
    if (fullName.trim().length < 3 || !birthDate || !email.includes("@") || phone.replace(/\D/g, "").length < 8) {
      toast.error("Confira nome, nascimento, e-mail e telefone.");
      return;
    }
    if (age === null || age < 5 || age > 110) {
      toast.error("A idade informada não é válida para inscrição.");
      return;
    }
    if ((track === "kids_teens" && (age < 5 || age >= 18)) || (track === "adults" && age < 18)) {
      toast.error(track === "kids_teens" ? "Esta turma atende pessoas de 5 a 17 anos." : "O curso adulto é destinado a pessoas com 18 anos ou mais.");
      return;
    }
    if (minor && (!guardianName.trim() || guardianPhone.replace(/\D/g, "").length < 8 || !guardianConsent)) {
      toast.error("Preencha os dados e a autorização do responsável legal.");
      return;
    }
    if (!dataConsent) {
      toast.error("É necessário aceitar o uso dos dados para processar a inscrição.");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        full_name: fullName.trim(),
        birth_date: birthDate,
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        course_track: track,
        guardian_name: minor ? guardianName.trim() : null,
        guardian_phone: minor ? guardianPhone.trim() : null,
        guardian_relation: minor ? guardianRelation.trim() || null : null,
        guardian_consent: minor && guardianConsent,
        data_consent: dataConsent,
        availability: availability.trim() || null,
        status: "pendente",
      };
      const { error } = await supabase.from("course_enrollments").insert(payload);
      if (error) throw error;
      setSubmitted(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar sua inscrição. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  if (submitted) {
    return <main className="min-h-screen bg-background px-5 py-16"><div className="mx-auto max-w-xl border border-border p-8 text-center">
      <CheckCircle2 className="mx-auto mb-4 size-10 text-accent" />
      <p className="eyebrow mb-3">May Company · Cursos</p>
      <h1 className="font-display text-4xl">Inscrição recebida</h1>
      <p className="mt-4 text-muted-foreground">A equipe da May Company recebeu seus dados. Entraremos em contato pelo e-mail ou telefone informado para apresentar os próximos passos.</p>
      <Button asChild className="mt-8"><Link to="/">Voltar ao início</Link></Button>
    </div></main>;
  }

  return <main className="min-h-screen bg-background px-5 py-10 sm:py-16">
    <div className="mx-auto max-w-3xl">
      <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Voltar</Link>
      <p className="eyebrow mb-3">May Company · Formação</p>
      <h1 className="font-display text-5xl sm:text-6xl">Inscrição nos cursos</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">Preencha o formulário para demonstrar interesse. A inscrição será analisada pela equipe; a vaga só será confirmada após contato da agência.</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => setTrack("kids_teens")} className={`border p-4 text-left transition-colors ${track === "kids_teens" ? "border-accent bg-accent/10" : "border-border"}`}>
          <span className="eyebrow">Turma infantojuvenil</span><span className="mt-2 block font-display text-2xl">5 a 17 anos</span>
        </button>
        <button type="button" onClick={() => setTrack("adults")} className={`border p-4 text-left transition-colors ${track === "adults" ? "border-accent bg-accent/10" : "border-border"}`}>
          <span className="eyebrow">Turma adulta</span><span className="mt-2 block font-display text-2xl">18 anos ou mais</span>
        </button>
      </div>
      <form onSubmit={submit} className="mt-8 space-y-6 border border-border p-5 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nome completo"><Input required maxLength={120} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" /></Field>
          <Field label="Data de nascimento"><Input required type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} /></Field>
          <Field label="E-mail"><Input required type="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <Field label="Telefone / WhatsApp"><Input required type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></Field>
        </div>
        {age !== null && <p className="text-sm text-muted-foreground">Idade calculada: {age} anos</p>}
        {minor && <section className="space-y-4 border border-border bg-muted/30 p-4">
          <h2 className="font-display text-2xl">Dados do responsável legal</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Nome do responsável"><Input required value={guardianName} onChange={(e) => setGuardianName(e.target.value)} maxLength={120} /></Field>
            <Field label="Telefone do responsável"><Input required type="tel" value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} maxLength={30} /></Field>
            <Field label="Parentesco"><Input value={guardianRelation} onChange={(e) => setGuardianRelation(e.target.value)} maxLength={60} /></Field>
          </div>
          <label className="flex items-start gap-3 text-sm"><input className="mt-1" type="checkbox" checked={guardianConsent} onChange={(e) => setGuardianConsent(e.target.checked)} /><span>Declaro ser responsável legal e autorizo o envio desta inscrição e o contato da May Company sobre o curso.</span></label>
        </section>}
        <Field label="Disponibilidade ou observações (opcional)"><textarea className={selectClass + " min-h-24"} value={availability} onChange={(e) => setAvailability(e.target.value)} maxLength={500} placeholder="Informe dias e horários de preferência." /></Field>
        <div className="hidden" aria-hidden="true"><label>Não preencher<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label></div>
        <label className="flex items-start gap-3 text-sm"><input className="mt-1" type="checkbox" checked={dataConsent} onChange={(e) => setDataConsent(e.target.checked)} /><span>Autorizo a May Company a utilizar estes dados para analisar e responder à inscrição, conforme a política de privacidade.</span></label>
        <Button type="submit" className="w-full sm:w-auto" disabled={busy}>{busy ? "Enviando…" : "Enviar inscrição"}</Button>
      </form>
      <p className="mt-5 text-xs text-muted-foreground">O envio não garante matrícula nem reserva de vaga. Para menores, a inscrição depende da autorização do responsável legal.</p>
    </div>
  </main>;
}
