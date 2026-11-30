import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/castings/")({
  
  head: () => ({ meta: [{ title: "Castings — MAY CASTING DESK" }, { name: "description", content: "Castings" }, { property: "og:title", content: "Castings" }, { property: "og:description", content: "Castings" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Castings" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
