import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/app/ui-bits";
import { jobTypeLabel } from "@/lib/constants";
import { brl, fmtDate } from "@/lib/model-utils";

type PublicCasting = {
  id: string; title: string; client: string | null; job_type: string; description: string | null;
  desired_profile: string | null; gender_req: string | null; age_min: number | null; age_max: number | null;
  height_min: number | null; height_max: number | null; dress_size: string | null; categories: string[];
  city: string | null; location: string | null; event_date: string | null; event_time: string | null;
  fee: number | null; show_fee: boolean; payment_method: string | null; deadline: string | null;
  status: string; mode: string;
};

export const Route = createFileRoute("/convite/$id")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Convite para casting — May Company" },
    { name: "description", content: "Confira os detalhes desta oportunidade da May Company." },
    { name: "robots", content: "noindex, nofollow" },
    { property: "og:title", content: "Convite para casting — May Company" },
    { property: "og:description", content: "Oportunidade de trabalho da May Company." },
  ] }),
  component: PublicCastingInvite,
});

function PublicCastingInvite() {
  const { id } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["public-casting-invite", id],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("get_public_casting_invite", { _casting_id: id });
      if (error) throw error;
      return data as PublicCasting | null;
    },
    retry: false,
    staleTime: 60_000,
  });

  if (isLoading) return <main className="mx-auto max-w-2xl px-5 py-16"><p className="eyebrow">May Company</p><p className="mt-6 text-sm text-muted-foreground">Carregando oportunidade…</p></main>;
  if (!data) return <main className="mx-auto max-w-2xl px-5 py-16"><p className="eyebrow">May Company · Casting</p><h1 className="mt-5 font-display text-4xl">Convite indisponível</h1><p className="mt-3 text-sm text-muted-foreground">Este link pode ter expirado ou a oportunidade não está mais disponível. Entre em contato com a agência.</p></main>;

  const profile = [
    data.gender_req,
    data.age_min != null || data.age_max != null ? "Idade: " + (data.age_min ?? "—") + " a " + (data.age_max ?? "—") + " anos" : null,
    data.height_min != null || data.height_max != null ? "Altura: " + (data.height_min ?? "—") + " a " + (data.height_max ?? "—") + " cm" : null,
    data.dress_size ? "Manequim: " + data.dress_size : null,
    data.desired_profile,
  ].filter(Boolean);

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
      <p className="eyebrow">May Company · Agência · Produção · Booking</p>
      <div className="mt-10 border-b border-border pb-8">
        <Tag>Convite para casting</Tag>
        <h1 className="mt-5 font-display text-5xl leading-[0.95] sm:text-6xl">{data.title}</h1>
        {data.client && <p className="mt-4 text-sm text-muted-foreground">{data.client}</p>}
        <p className="mt-5 text-xs uppercase tracking-[0.18em] text-muted-foreground">{jobTypeLabel(data.job_type)}</p>
      </div>
      <section className="grid gap-5 border-b border-border py-7 sm:grid-cols-2">
        <div className="flex gap-3"><CalendarDays className="mt-0.5 size-5 text-muted-foreground" /><div><p className="eyebrow">Data do trabalho</p><p className="mt-1 text-sm">{fmtDate(data.event_date)}{data.event_time ? " · " + data.event_time : ""}</p></div></div>
        <div className="flex gap-3"><MapPin className="mt-0.5 size-5 text-muted-foreground" /><div><p className="eyebrow">Local</p><p className="mt-1 text-sm">{[data.city, data.location].filter(Boolean).join(" · ") || "A confirmar"}</p></div></div>
        {data.show_fee && data.fee != null && <div className="flex gap-3"><Wallet className="mt-0.5 size-5 text-muted-foreground" /><div><p className="eyebrow">Cachê</p><p className="mt-1 text-sm">{brl(data.fee)}</p></div></div>}
        {data.deadline && <div><p className="eyebrow">Prazo para interesse</p><p className="mt-1 text-sm">{fmtDate(data.deadline)}</p></div>}
      </section>
      {data.description && <section className="border-b border-border py-7"><p className="eyebrow mb-3">Sobre o trabalho</p><p className="whitespace-pre-line text-sm leading-relaxed">{data.description}</p></section>}
      {profile.length > 0 && <section className="border-b border-border py-7"><p className="eyebrow mb-3">Perfil procurado</p><div className="space-y-2 text-sm">{profile.map((item, i) => <p key={i}>{item}</p>)}</div></section>}
      {data.payment_method && <section className="border-b border-border py-7"><p className="eyebrow mb-2">Pagamento</p><p className="text-sm">{data.payment_method}</p></section>}
      <section className="py-8">
        <h2 className="font-display text-3xl">Tem interesse nesta oportunidade?</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">Entre ou crie sua conta na May Company para continuar. A equipe da agência fará a avaliação e acompanhará sua participação pelo painel de castings.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild><Link to="/auth" search={{ mode: "signup", next: "/castings/" + data.id } as any}>Quero participar</Link></Button>
          <Button asChild variant="outline"><Link to="/auth" search={{ next: "/castings/" + data.id } as any}>Já tenho cadastro</Link></Button>
        </div>
      </section>
      <p className="border-t border-border pt-5 text-xs text-muted-foreground">May Company · Oportunidades oficiais de casting</p>
    </main>
  );
}
