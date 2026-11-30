import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/calendario")({
  
  head: () => ({ meta: [{ title: "Calendário — MAY CASTING DESK" }, { name: "description", content: "Calendário" }, { property: "og:title", content: "Calendário" }, { property: "og:description", content: "Calendário" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Calendário" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
