import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "May Company — Plataforma de castings da May Company" },
      { name: "description", content: "Cadastro de modelos, castings abertos e privados, seleção e bookings da May Company." },
      { property: "og:title", content: "May Company" },
      { property: "og:description", content: "Cadastro de modelos, castings, seleção e bookings da May Company." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <img src="/may-company-logo.svg" alt="May Company — Agência, Produção e Booking" className="h-auto w-44 sm:w-52" />
        <Link to="/auth" className="eyebrow hover:text-foreground">Entrar</Link>
      </header>
      <main className="mx-auto max-w-6xl px-5">
        <section className="grid gap-10 border-t border-foreground pt-10 pb-20 md:grid-cols-12 md:pt-16">
          <div className="md:col-span-8">
            <p className="eyebrow mb-6">AGÊNCIA • PRODUÇÃO • BOOKING</p>
            <h1 className="text-6xl leading-[0.9] sm:text-8xl">
              O casting,<br /><em className="text-accent">em ordem.</em>
            </h1>
            <p className="mt-8 max-w-lg text-base text-muted-foreground">
              Cadastro de modelos, aprovação, castings abertos e privados, convites, shortlist e bookings — num só lugar,
              com seus dados e documentos protegidos.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/auth" search={{ mode: "signup" }}>Quero me cadastrar como modelo</Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/auth">Já tenho conta</Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/inscricao-cursos">Inscrição nos cursos</Link></Button>
            </div>
          </div>
          <aside className="space-y-6 md:col-span-4 md:border-l md:border-border md:pl-8">
            {[
              ["01", "Cadastro", "Envie medidas, materiais e documentos. Seu perfil passa pela aprovação da agência."],
              ["02", "Oportunidades", "Veja castings compatíveis, inscreva-se e responda convites com sua disponibilidade."],
              ["03", "Trabalho", "Acompanhe seleção, bookings, horários e pagamentos na sua área."],
            ].map(([n, t, d]) => (
              <div key={n}>
                <p className="eyebrow">{n}</p>
                <p className="font-display text-2xl">{t}</p>
                <p className="text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </aside>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl border-t border-border px-5 py-6 text-xs text-muted-foreground">
        © May Company. Documentos pessoais são privados e acessados apenas pela equipe autorizada.
      </footer>
    </div>
  );
}
