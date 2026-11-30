import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/modelos/$id")({
  
  head: () => ({ meta: [{ title: "Modelo — MAY CASTING DESK" }, { name: "description", content: "Modelo" }, { property: "og:title", content: "Modelo" }, { property: "og:description", content: "Modelo" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Modelo" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
