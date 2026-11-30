import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/castings/$id")({
  
  head: () => ({ meta: [{ title: "Casting — MAY CASTING DESK" }, { name: "description", content: "Casting" }, { property: "og:title", content: "Casting" }, { property: "og:description", content: "Casting" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Casting" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
