import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/modelos/novo")({
  
  head: () => ({ meta: [{ title: "Novo modelo — MAY CASTING DESK" }, { name: "description", content: "Novo modelo" }, { property: "og:title", content: "Novo modelo" }, { property: "og:description", content: "Novo modelo" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Novo modelo" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
