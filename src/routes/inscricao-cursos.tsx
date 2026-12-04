import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Globe2, Users } from "lucide-react";
import { courseEnrollmentClient } from "@/lib/course-enrollments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, selectClass } from "@/components/app/ui-bits";

export const Route = createFileRoute("/inscricao-cursos")({
  head: () => ({
    meta: [
      { title: "Cursos e inscrições — May Company" },
      { name: "description", content: "Inscrições para os cursos da May Company." },
      { property: "og:title", content: "Cursos e inscrições — May Company" },
      { property: "og:description", content: "Escolha seu curso e envie sua inscrição." },
    ],
  }),
  component: CourseEnrollmentPage,
});

type Track = "adults" | "kids_teens";

const courses = [
  {
    track: "adults" as const,
    title: "Preparação para o Mercado Internacional",
    audience: "18 anos ou mais",
    description: "Preparação técnica para modelos que desejam apresentar seu material a mercados internacionais.",
    topics: [
      "Técnica de passarela e postura profissional",
      "Interpretação e expressão diante da câmera",
      "Poses para campanhas, editoriais e fotografia comercial",
      "Apresentação profissional e comportamento em castings",
    ],
    icon: Globe2,
  },
  {
    track: "kids_teens" as const,
    title: "Model Kit Team",
    audience: "De 5 a 17 anos",
    description: "Formação para crianças e adolescentes em passarela, expressão e preparação para trabalhos de moda e publicidade.",
    topics: [
      "Passarela, postura e coordenação",
      "Interpretação e expressão corporal",
      "Poses para fotos, campanhas e editoriais",
      "Desenvolvimento de confiança diante das câmeras",
    ],
    icon: Users,
  },
];

function CourseEnrollmentPage() {
  const [track, setTrack] = useState<Track | null>(null);
  const [success, setSuccess] = useState(false);
  const course = courses.find((item) => item.track === track);

  if (success) {
    return (
      <main className="min-h-screen bg-background px-5 py-16">
        <section className="mx-auto max-w-xl border border-border p-8 text-center">
          <CheckCircle2 className="mx-auto mb-4 size-10 text-accent" />
          <p className="eyebrow mb-3">May Company · Formação</p>
          <h1 className="font-display text-4xl">Inscrição recebida</h1>
          <p className="mt-4 text-muted-foreground">
            Seus dados foram gravados. A equipe da May Company entrará em contato para informar as próximas etapas.
          </p>
          <Button className="mt-8" onClick={() => { setSuccess(false); setTrack(null); }}>
            Voltar aos cursos
          </Button>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Voltar ao início
        </Link>
        <p className="eyebrow mb-3">May Company · Formação</p>
        <h1 className="font-display text-5xl sm:text-6xl">Cursos</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Selecione uma formação. Cada curso tem seu próprio formulário de inscrição.
        </p>

        {!course ? (
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {courses.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.track} className="flex flex-col border border-border bg-card p-6 sm:p-8">
                  <div className="mb-5 flex size-12 items-center justify-center border border-border">
                    <Icon className="size-6" />
                  </div>
                  <p className="eyebrow">{item.audience}</p>
                  <h2 className="mt-2 font-display text-3xl leading-tight">{item.title}</h2>
                  <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                  <div className="mt-6">
                    <p className="eyebrow mb-3">Conteúdo</p>
                    <ul className="space-y-2 text-sm">
                      {item.topics.map((topic) => (
                        <li key={topic} className="flex gap-2"><span className="text-accent">—</span><span>{topic}</span></li>
                      ))}
                    </ul>
                  </div>
                  <Button className="mt-8 w-full" onClick={() => setTrack(item.track)}>
                    Inscrever-se
                  </Button>
                </article>
              );
            })}
          </div>
        ) : (
          <section className="mx-auto mt-10 max-w-3xl border border-border p-5 sm:p-8">
            <button type="button" onClick={() => setTrack(null)} className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-4" /> Trocar de curso
            </button>
            <p className="eyebrow">{course.audience}</p>
            <h2 className="mt-2 font-display text-4xl">{course.title}</h2>
            <p className="mt-3 text-sm text-muted-foreground">{course.description}</p>
            <EnrollmentForm track={course.track} onSuccess={() => setSuccess(true)} />
          </section>
        )}
      </div>
    </main>
  );
}

function calculateAge(value: string): number | null {
  if (!value) return null;
  const birth = new Date(value + "T12:00:00");
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age--;
  return age;
}

function getSupabaseBuildDiagnostic(): string {
  const configuredUrl = import.meta.env["VITE_SUPABASE_URL"] ?? "";
  const configuredKey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? "";
  let projectRef = "não identificado";
  try {
    projectRef = new URL(configuredUrl).hostname.split(".")[0] || projectRef;
  } catch {
    // Keep the diagnostic safe when the URL is missing or malformed.
  }
  const keyType = configuredKey.startsWith("sb_publishable_")
    ? "sb_publishable"
    : configuredKey.startsWith("eyJ")
      ? "JWT legado"
      : configuredKey
        ? "formato desconhecido"
        : "ausente";
  return `Diagnóstico da compilação: projeto=${projectRef}; tipo_da_chave=${keyType}; tamanho_da_chave=${configuredKey.length}.`;
}

function getSubmissionError(error: unknown): string {
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const message = typeof value.message === "string" ? value.message : error instanceof Error ? error.message : "";
  const code = typeof value.code === "string" ? value.code : "";

  if (/invalid api key|invalid.*apikey|api key.*invalid/i.test(message)) {
    return `O Supabase rejeitou a chave pública enviada pelo site. ${getSupabaseBuildDiagnostic()} Confira se o projeto informado é dhiqmtkkpdgetqjjmqsh e se a chave é a publishable criada nesse mesmo projeto. Não envie a chave completa em mensagens ou capturas.`;
  }
  if (code === "PGRST205" || code === "42P01") {
    return "A tabela de inscrições não foi encontrada no banco conectado. Confirme se o site está usando o projeto Supabase da May Company.";
  }
  if (code === "42501") {
    return "O banco bloqueou a gravação por permissão. É necessário revisar a política pública de INSERT de course_enrollments.";
  }
  if (code === "23514" || code === "P0001") {
    return message || "Os dados enviados não passaram pela validação do banco.";
  }
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return "O navegador não conseguiu alcançar o Supabase. Verifique a URL do projeto e a conexão de rede.";
  }
  return "Não foi possível gravar a inscrição. A equipe técnica precisa verificar a resposta do Supabase.";
}

function EnrollmentForm({ track, onSuccess }: { track: Track; onSuccess: () => void }) {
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
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const age = calculateAge(birthDate);
  const minor = age !== null && age < 18;
  const isKids = track === "kids_teens";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError("");
    if (honeypot.trim()) return;

    const normalizedEmail = email.trim().toLowerCase();
    const phoneDigits = phone.replace(/\D/g, "");
    const birth = new Date(birthDate + "T12:00:00");
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

    if (fullName.trim().length < 3 || fullName.trim().length > 120 ||
      !birthDate || Number.isNaN(birth.getTime()) || birth > new Date() ||
      !emailValid || phoneDigits.length < 8 || phoneDigits.length > 15) {
      toast.error("Confira nome, nascimento, e-mail e telefone com DDD.");
      return;
    }
    if (age === null || age < 5 || age > 110 || (isKids ? age >= 18 : age < 18)) {
      toast.error(isKids ? "O Model Kit Team atende pessoas de 5 a 17 anos." : "O curso internacional é destinado a pessoas com 18 anos ou mais.");
      return;
    }
    if (minor && (!guardianName.trim() || guardianPhone.replace(/\D/g, "").length < 8 || !guardianConsent)) {
      toast.error("Preencha os dados e a autorização do responsável legal.");
      return;
    }
    if (!dataConsent) {
      toast.error("É necessário autorizar o uso dos dados para processar a inscrição.");
      return;
    }

    setBusy(true);
    try {
      const { error } = await courseEnrollmentClient.from("course_enrollments").insert({
        full_name: fullName.trim(),
        birth_date: birthDate,
        email: normalizedEmail,
        phone: phone.trim(),
        course_track: track,
        guardian_name: minor ? guardianName.trim() : null,
        guardian_phone: minor ? guardianPhone.trim() : null,
        guardian_relation: minor ? guardianRelation.trim() || null : null,
        guardian_consent: minor && guardianConsent,
        data_consent: true,
        availability: availability.trim() || null,
        status: "pendente",
      });
      if (error) throw error;
      onSuccess();
    } catch (error) {
      console.error("[May Company course enrollment]", error);
      const message = getSubmissionError(error);
      setSubmitError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-6 border-t border-border pt-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nome completo"><Input required maxLength={120} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" /></Field>
        <Field label="Data de nascimento"><Input required type="date" max={new Date().toISOString().slice(0, 10)} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} /></Field>
        <Field label="E-mail"><Input required type="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <Field label="Telefone / WhatsApp"><Input required type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></Field>
      </div>

      {age !== null && <p className="text-sm text-muted-foreground">Idade calculada: {age} anos</p>}

      {minor && (
        <section className="space-y-4 border border-border bg-muted/30 p-4">
          <h3 className="font-display text-2xl">Dados do responsável legal</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Nome do responsável"><Input required value={guardianName} onChange={(e) => setGuardianName(e.target.value)} maxLength={120} /></Field>
            <Field label="Telefone do responsável"><Input required type="tel" value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} maxLength={30} /></Field>
            <Field label="Parentesco"><Input value={guardianRelation} onChange={(e) => setGuardianRelation(e.target.value)} maxLength={60} /></Field>
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input className="mt-1" type="checkbox" checked={guardianConsent} onChange={(e) => setGuardianConsent(e.target.checked)} />
            <span>Declaro ser responsável legal e autorizo a inscrição e o contato da May Company sobre o curso.</span>
          </label>
        </section>
      )}

      <Field label="Disponibilidade ou observações (opcional)">
        <textarea className={selectClass + " min-h-24"} value={availability} onChange={(e) => setAvailability(e.target.value)} maxLength={500} placeholder="Informe dias e horários de preferência." />
      </Field>

      <div className="hidden" aria-hidden="true">
        <label>Não preencher<input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} /></label>
      </div>

      <label className="flex items-start gap-3 text-sm">
        <input className="mt-1" type="checkbox" checked={dataConsent} onChange={(e) => setDataConsent(e.target.checked)} />
        <span>Autorizo a May Company a utilizar estes dados para analisar e responder à inscrição, conforme a política de privacidade.</span>
      </label>

      {submitError && <div role="alert" className="border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">{submitError}</div>}

      <Button type="submit" className="w-full sm:w-auto" disabled={busy}>
        {busy ? "Enviando…" : "Enviar inscrição"}
      </Button>
      <p className="text-xs text-muted-foreground">
        O envio não garante matrícula nem reserva de vaga. {isKids ? "Para menores, a inscrição depende da autorização do responsável legal." : "A equipe entrará em contato para informar as próximas etapas."}
      </p>
    </form>
  );
}
