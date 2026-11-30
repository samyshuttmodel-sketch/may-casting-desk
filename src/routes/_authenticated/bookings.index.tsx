import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/bookings/")({
  
  head: () => ({ meta: [{ title: "Bookings — MAY CASTING DESK" }, { name: "description", content: "Bookings" }, { property: "og:title", content: "Bookings" }, { property: "og:description", content: "Bookings" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Bookings" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
