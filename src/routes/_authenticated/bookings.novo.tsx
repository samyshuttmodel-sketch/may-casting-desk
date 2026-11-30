import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/bookings/novo")({
  
  head: () => ({ meta: [{ title: "Novo booking — MAY CASTING DESK" }, { name: "description", content: "Novo booking" }, { property: "og:title", content: "Novo booking" }, { property: "og:description", content: "Novo booking" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Novo booking" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
