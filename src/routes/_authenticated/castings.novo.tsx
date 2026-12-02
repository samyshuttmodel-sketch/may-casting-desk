import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSession } from "@/lib/use-session";
import { CastingForm } from "@/components/app/casting-form";
import { PageHeader, Restricted } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/castings/novo")({
  head: () => ({ meta: [{ title: "Novo casting — MAY CASTING DESK" }, { name: "description", content: "Criar casting." }, { property: "og:title", content: "Novo casting" }, { property: "og:description", content: "Criar casting." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Novo,
});

function Novo() {
  const s = useSession();
  const navigate = useNavigate();
  if (!s.isStaff) return <Restricted />;
  return (
    <>
      <PageHeader eyebrow="Castings" title="Novo casting" />
      <CastingForm casting={null} onSaved={(id) => navigate({ to: "/castings/$id", params: { id } })} />
    </>
  );
}
