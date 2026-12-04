import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicPortfolio } from "@/lib/portfolio";

export const Route = createFileRoute("/portfolio/$token")({
  ssr: false,
  head: () => ({ meta: [{ title: "Portfólio — May Company" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }] }),
  component: PublicPortfolioPage,
});

function PublicPortfolioPage() {
  const { token } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["public-portfolio", token],
    queryFn: () => fetchPublicPortfolio(token),
    staleTime: 60 * 1000,
    gcTime: 0,
    retry: false,
  });
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-10 sm:px-8">
      <p className="eyebrow mb-8">May Company · Portfólio</p>
      {isLoading || !data ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="aspect-[3/4] animate-pulse bg-muted" />)}</div>
      ) : !data.ok ? (
        <div className="border border-dashed border-border px-6 py-14 text-center">
          <p className="font-display text-2xl">{data.reason === "expirado" ? "Este link expirou" : "Portfólio indisponível"}</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Solicite um novo link à agência.</p>
        </div>
      ) : (
        <>
          <h1 className="text-4xl leading-none sm:text-6xl">{data.portfolio.displayName}</h1>
          {data.portfolio.bio && <p className="mt-4 max-w-2xl whitespace-pre-line text-sm text-muted-foreground">{data.portfolio.bio}</p>}
          <div className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {data.portfolio.media.map((m, i) =>
              m.kind.startsWith("video") ? (
                <video key={i} src={m.url} controls preload="metadata" className="aspect-[3/4] w-full bg-muted object-cover" />
              ) : (
                <img key={i} src={m.url} alt={`${data.portfolio.displayName} — foto ${i + 1}`} loading="lazy" className="aspect-[3/4] w-full bg-muted object-cover" />
              ),
            )}
          </div>
          {data.portfolio.media.length === 0 && <p className="mt-8 text-sm text-muted-foreground">Nenhuma mídia disponível.</p>}
        </>
      )}
    </main>
  );
}
