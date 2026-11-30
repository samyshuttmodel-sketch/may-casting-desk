import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/relatorios")({
  
  head: () => ({ meta: [{ title: "Relatórios — MAY CASTING DESK" }, { name: "description", content: "Relatórios" }, { property: "og:title", content: "Relatórios" }, { property: "og:description", content: "Relatórios" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Relatórios" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
