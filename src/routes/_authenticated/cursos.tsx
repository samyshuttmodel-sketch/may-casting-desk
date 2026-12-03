import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, GraduationCap, Users } from "lucide-react";
import { PageHeader, Restricted, Tag } from "@/components/app/ui-bits";
import { useSession } from "@/lib/use-session";

export const Route = createFileRoute("/_authenticated/cursos")({
  head: () => ({ meta: [{ title: "Cursos — MAY CASTING DESK" }, { name: "description", content: "Cursos de formação da May Company" }] }),
  component: Courses,
});

const programs = [
  {
    id: "kids-teens",
    title: "Curso — Turma 5 a 17 anos",
    age: "5 a 17 anos",
    description: "Formação inicial para crianças e adolescentes interessados no universo da moda e da atuação diante das câmeras.",
    topics: ["Passarela e postura", "Expressão corporal e interpretação", "Poses para fotos, campanhas e editoriais", "Desenvolvimento de presença e confiança"],
    note: "A participação de menores deve seguir os procedimentos de autorização e acompanhamento do responsável.",
  },
  {
    id: "adults",
    title: "Curso — Adultos",
    age: "18 anos ou mais",
    description: "Preparação para adultos que desejam desenvolver técnica e segurança para trabalhos de moda, publicidade e audiovisual.",
    topics: ["Técnica de passarela e postura", "Interpretação e expressão diante da câmera", "Poses para campanhas e editoriais", "Apresentação profissional e preparação para castings"],
    note: "Conteúdo direcionado à preparação para oportunidades profissionais e castings.",
  },
];

function Courses() {
  const session = useSession();
  if (!session.isStaff) return <Restricted />;

  return (
    <>
      <PageHeader eyebrow="Formação May Company" title="Cursos" description="Organize as modalidades de formação da agência e consulte o público e os conteúdos de cada turma." />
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
      <p className="mt-6 text-xs text-muted-foreground">Esta área apresenta as modalidades de curso. Valores, calendário de aulas, matrículas e controle de alunos ainda não estão cadastrados nesta etapa.</p>
    </>
  );
}
