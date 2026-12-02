import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSession } from "@/lib/use-session";
import { ModelForm } from "@/components/app/model-form";
import { PageHeader, Restricted } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/modelos/novo")({
  head: () => ({ meta: [{ title: "Novo modelo — MAY CASTING DESK" }, { name: "description", content: "Cadastro de modelo pela agência." }, { property: "og:title", content: "Novo modelo" }, { property: "og:description", content: "Cadastro de modelo pela agência." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Novo,
});

function Novo() {
  const s = useSession();
  const navigate = useNavigate();
  if (!s.isStaff) return <Restricted />;
  return (
    <>
      <PageHeader eyebrow="Banco" title="Novo modelo" description="Cadastro feito pela agência. Materiais e documentos podem ser enviados na ficha após salvar." />
      <ModelForm model={null} mode="staff" onSaved={(id) => navigate({ to: "/modelos/$id", params: { id } })} />
    </>
  );
}
