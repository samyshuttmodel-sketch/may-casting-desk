import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/notificacoes")({
  
  head: () => ({ meta: [{ title: "Notificações — MAY CASTING DESK" }, { name: "description", content: "Notificações" }, { property: "og:title", content: "Notificações" }, { property: "og:description", content: "Notificações" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Notificações" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
