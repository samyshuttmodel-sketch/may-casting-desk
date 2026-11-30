import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/castings/novo")({
  
  head: () => ({ meta: [{ title: "Novo casting — MAY CASTING DESK" }, { name: "description", content: "Novo casting" }, { property: "og:title", content: "Novo casting" }, { property: "og:description", content: "Novo casting" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Novo casting" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
