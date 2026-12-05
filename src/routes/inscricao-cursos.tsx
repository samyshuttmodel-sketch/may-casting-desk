import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Globe2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/inscricao-cursos")({
  head: () => ({
    meta: [
      { title: "Cursos e inscrições — May Company" },
      { name: "description", content: "Conheça os cursos da May Company." },
      { property: "og:title", content: "Cursos e inscrições — May Company" },
      { property: "og:description", content: "Conheça as formações da May Company." },
    ],
  }),
  component: CourseEnrollmentPage,
});

const INTERNATIONAL_FORM_URL = "https://forms.gle/aDjnrYx9nTtGn1RR6";
const KIDS_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSd_3AXAgAB65xOZZQhV8EXH4lxjy3HTYCw-PTvYr4qAmxNRvg/viewform";

const courses = [
  {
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
    kind: "international" as const,
  },
  {
    title: "Modelos Kids & Teens",
    audience: "De 5 a 17 anos",
    description: "Formação para crianças e adolescentes em passarela, expressão e preparação para trabalhos de moda e publicidade.",
    topics: [
      "Passarela, postura e coordenação",
      "Interpretação e expressão corporal",
      "Poses para fotos, campanhas e editoriais",
      "Desenvolvimento de confiança diante das câmeras",
      "Certificado de conclusão ao final do curso",
    ],
    icon: Users,
    kind: "kids" as const,
  },
];

function CourseEnrollmentPage() {
  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Voltar ao início
        </Link>
        <p className="eyebrow mb-3">May Company · Formação</p>
        <h1 className="font-display text-5xl sm:text-6xl">Cursos</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Selecione uma formação. Cada curso tem seu próprio formulário de inscrição no Google Forms.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {courses.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.kind} className="flex flex-col border border-border bg-card p-6 sm:p-8">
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
                <div className="mt-6 border border-border bg-muted/40 p-4">
                  <p className="eyebrow mb-2">Reposição de aulas</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Em caso de falta, o aluno pode repor a aula. Cada aula de reposição é paga; consulte o valor com a equipe.
                  </p>
                </div>
                {item.kind === "international" ? (
                  <Button asChild className="mt-8 w-full">
                    <a href={INTERNATIONAL_FORM_URL} target="_blank" rel="noopener noreferrer">
                      Abrir formulário
                    </a>
                  </Button>
                ) : (
                  <Button asChild className="mt-8 w-full">
                    <a href={KIDS_FORM_URL} target="_blank" rel="noopener noreferrer">
                      Abrir formulário
                    </a>
                  </Button>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
