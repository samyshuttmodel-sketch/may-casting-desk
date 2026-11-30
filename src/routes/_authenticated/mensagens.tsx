import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/mensagens")({
  
  head: () => ({ meta: [{ title: "Mensagens — MAY CASTING DESK" }, { name: "description", content: "Mensagens" }, { property: "og:title", content: "Mensagens" }, { property: "og:description", content: "Mensagens" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Mensagens" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
