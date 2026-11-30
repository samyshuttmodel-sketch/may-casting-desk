import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, EmptyState } from "@/components/app/ui-bits";

export const Route = createFileRoute("/_authenticated/bookings/$id")({
  
  head: () => ({ meta: [{ title: "Booking — MAY CASTING DESK" }, { name: "description", content: "Booking" }, { property: "og:title", content: "Booking" }, { property: "og:description", content: "Booking" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => (
    <>
      <PageHeader title="Booking" />
      <EmptyState title="Em desenvolvimento">Esta tela ainda será concluída.</EmptyState>
    </>
  ),
});
