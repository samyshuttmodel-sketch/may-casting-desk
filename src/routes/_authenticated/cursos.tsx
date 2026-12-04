import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { courseEnrollmentClient, type Enrollment } from "@/lib/course-enrollments";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { BookOpen, GraduationCap, Users, ExternalLink } from "lucide-react";
import { PageHeader, Restricted, Tag } from "@/components/app/ui-bits";
import { useSession } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/cursos")({
  head: () => ({ meta: [{ property: "og:title", content: "Cursos — MAY CASTING DESK" }, { property: "og:description", content: "Cursos de formação da May Company" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Cursos — MAY CASTING DESK" }, { name: "description", content: "Cursos de formação da May Company" }] }),
  component: Courses,
});

const programs = [
  {
    id: "model-kit-team",
    title: "Model Kit Team",
    age: "5 a 17 anos",
    description: "Formação para crianças e adolescentes com atividades de passarela, expressão e desenvolvimento de repertório para trabalhos de moda e publicidade, respeitando cada faixa etária.",
    topics: ["Passarela, postura e coordenação", "Interpretação e expressão corporal", "Poses para fotos, campanhas e editoriais", "Desenvolvimento de confiança diante das câmeras"],
    note: "A participação de menores deve seguir os procedimentos de autorização e acompanhamento do responsável.",
  },
  {
    id: "adults",
    title: "Preparação para o Mercado Internacional",
    age: "18 anos ou mais",
    description: "Preparação técnica para modelos que desejam apresentar seu material a mercados internacionais e participar de processos seletivos fora do Brasil.",
    topics: ["Técnica de passarela e postura profissional", "Interpretação e expressão diante da câmera", "Poses para campanhas, editoriais e fotografia comercial", "Preparação de apresentação e comportamento em castings"],
    note: "Conteúdo direcionado à preparação para oportunidades profissionais e castings.",
  },
];


function Courses() {
  const session = useSession();
  const qc = useQueryClient();
  const { data: enrollments = [], error: enrollmentError } = useQuery({ queryKey: ["course-enrollments"], enabled: session.isStaff, queryFn: async () => { const { data, error } = await courseEnrollmentClient.from("course_enrollments").select("*").order("created_at", { ascending: false }); if (error) throw error; return (data ?? []) as Enrollment[]; } });
  async function changeStatus(id: string, status: string) { const { error } = await courseEnrollmentClient.from("course_enrollments").update({ status }).eq("id", id); if (error) { toast.error(error.message); return; } await qc.invalidateQueries({ queryKey: ["course-enrollments"] }); toast.success("Situação atualizada."); }
  if (!session.isStaff) return <Restricted />;

  return (
    <>
      <PageHeader eyebrow="Formação May Company" title="Cursos" description="Organize as modalidades de formação da agência e consulte o público e os conteúdos de cada turma." />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Link público para receber inscrições pelo site.</p><Button asChild><a href="/inscricao-cursos" target="_blank" rel="noopener noreferrer">Abrir formulários de inscrição <ExternalLink className="ml-2 size-4" /></a></Button></div>
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <div className="border border-border bg-card p-4">
          <div className="mb-2 flex items-center gap-2 text-muted-foreground"><Users className="size-4" /><span className="eyebrow">Público infantojuvenil</span></div>
          <p className="font-display text-2xl">5 a 17 anos</p>
        </div>
        <div className="border border-border bg-card p-4">
          <div className="mb-2 flex items-center gap-2 text-muted-foreground"><GraduationCap className="size-4" /><span className="eyebrow">Público adulto</span></div>
          <p className="font-display text-2xl">18 anos ou mais</p>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {programs.map((program) => (
          <article key={program.id} className="flex min-w-0 flex-col border border-border bg-card p-5 sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex size-11 items-center justify-center border border-border"><BookOpen className="size-5" /></div>
              <Tag tone="accent">{program.age}</Tag>
            </div>
            <h2 className="font-display text-2xl leading-tight">{program.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{program.description}</p>
            <div className="mt-6">
              <p className="eyebrow mb-3">Conteúdo programático</p>
              <ul className="space-y-2 text-sm">
                {program.topics.map((topic) => <li key={topic} className="flex gap-2"><span className="text-accent">—</span><span>{topic}</span></li>)}
              </ul>
            </div>
            <p className="mt-6 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">{program.note}</p>
          </article>
        ))}
      </div>
      <section className="mt-10"><div className="mb-4 flex items-center justify-between"><h2 className="font-display text-3xl">Inscrições recebidas</h2><span className="eyebrow">{enrollments.length} inscrições</span></div>{enrollmentError ? <div role="alert" className="border border-border p-5 text-sm text-destructive"><p className="font-medium">Não foi possível carregar as inscrições.</p><p className="mt-2">{enrollmentError instanceof Error ? enrollmentError.message : "Verifique a conexão com o Supabase e as permissões de leitura da tabela course_enrollments."}</p></div> : enrollments.length === 0 ? <p className="border border-border p-5 text-sm text-muted-foreground">Nenhuma inscrição recebida até o momento.</p> : <div className="space-y-3">{enrollments.map((entry) => <article key={entry.id} className="grid gap-3 border border-border p-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="font-medium">{entry.full_name}</p><p className="text-sm text-muted-foreground">{entry.course_track === "kids_teens" ? "Model Kit Team" : "Preparação para o Mercado Internacional"} · {new Date(entry.birth_date + "T12:00:00").toLocaleDateString("pt-BR")}</p><p className="text-xs text-muted-foreground">{entry.email} · {entry.phone}</p>{entry.guardian_name && <p className="text-xs text-muted-foreground">Responsável: {entry.guardian_name} · {entry.guardian_phone}</p>}</div><div className="flex flex-wrap items-center gap-2"><select aria-label={"Situação de " + entry.full_name} className="border border-border bg-background px-3 py-2 text-sm" value={entry.status} onChange={(e) => void changeStatus(entry.id, e.target.value)}><option value="pendente">Pendente</option><option value="contatado">Contatado</option><option value="matriculado">Matriculado</option><option value="lista_espera">Lista de espera</option><option value="recusado">Recusado</option></select></div></article>)}</div>}</section>
    </>
  );
}
