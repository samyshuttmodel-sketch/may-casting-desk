import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/modelos/comparar")({
  validateSearch: (s: Record<string, unknown>): { ids?: string } => (typeof s["ids"] === "string" ? { ids: s["ids"] } : {}),
  head: () => ({ meta: [{ title: "Comparar modelos — MAY CASTING DESK" }, { name: "description", content: "Comparar modelos" }, { property: "og:title", content: "Comparar modelos" }, { property: "og:description", content: "Comparar modelos" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Comparar modelos" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
