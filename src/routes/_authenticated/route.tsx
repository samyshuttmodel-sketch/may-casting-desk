import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Bell, Menu, X, LogOut, Sun, Moon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { loadSession } from "@/lib/session";
import { notificationsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const session = await loadSession();
    if (!session) throw redirect({ to: "/auth" });
    return { session };
  },
  component: Shell,
});

const STAFF_NAV = [
  { to: "/painel", label: "Painel" },
  { to: "/modelos", label: "Modelos" },
  { to: "/castings", label: "Castings" },
  { to: "/bookings", label: "Bookings" },
  { to: "/cursos", label: "Cursos" },
  { to: "/calendario", label: "Calendário" },
  { to: "/mensagens", label: "Mensagens" },
  { to: "/relatorios", label: "Relatórios" },
] as const;
const MODEL_NAV = [
  { to: "/painel", label: "Minha área" },
  { to: "/perfil", label: "Meu perfil" },
  { to: "/castings", label: "Oportunidades" },
  { to: "/bookings", label: "Meus trabalhos" },
  { to: "/calendario", label: "Agenda" },
] as const;

function Shell() {
  const { session } = Route.useRouteContext();
  const nav = session.role === "admin" ? [...STAFF_NAV, { to: "/financeiro", label: "Financeiro" }] : session.role === "booker" ? STAFF_NAV.filter((item) => item.to !== "/relatorios") : MODEL_NAV;
  const [open, setOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(
    () =>
      typeof window !== "undefined" &&
      window.localStorage.getItem("may-casting-desk-theme") === "dark",
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();
  const { data: notifs } = useQuery(notificationsQuery(session.userId));
  const unread = (notifs ?? []).filter((n) => !n.read_at).length;

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await router.invalidate();
    navigate({ to: "/auth", replace: true });
  }

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("may-casting-desk-theme", next ? "dark" : "light");
  }

  const links = (
    <nav className="flex flex-col gap-1">
      {nav.map((n) => (
        <Link key={n.to} to={n.to} onClick={() => setOpen(false)}
          className="px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          activeProps={{ className: "bg-sidebar-accent text-foreground font-medium" }}>
          {n.label}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className={cn("fixed inset-0 z-40 flex flex-col bg-sidebar p-5 lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-sidebar-border", open ? "flex" : "hidden lg:flex")}>
        <div className="mb-8 flex items-center justify-between">
          <Link to="/painel" className="leading-none">
            <img src="/may-company-logo.svg" alt="May Company — Agência, Produção e Booking" className="w-48 max-w-full" />
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Fechar menu"><X className="size-5" /></button>
        </div>
        {links}
        <div className="mt-auto space-y-3 border-t border-sidebar-border pt-4">
          <p className="eyebrow">{session.role === "admin" ? "Admin" : session.role === "booker" ? "Booker" : "Modelo"}</p>
          <p className="truncate text-xs text-muted-foreground">{session.email}</p>
          <button onClick={signOut} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><LogOut className="size-4" /> Sair</button>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/90 px-5 py-3 backdrop-blur">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu className="size-5" /></button>
          <img src="/may-company-logo.svg" alt="May Company" className="w-32 lg:hidden" />
          <span className="hidden lg:block" />
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              aria-label={darkMode ? "Ativar modo claro" : "Ativar modo escuro"}
              title={darkMode ? "Ativar modo claro" : "Ativar modo escuro"}
            >
              {darkMode ? <Sun className="size-5" /> : <Moon className="size-5" />}
              <span className="hidden sm:inline">{darkMode ? "Modo claro" : "Modo escuro"}</span>
            </button>
            <Link to="/notificacoes" className="relative" aria-label="Notificações">
              <Bell className="size-5" strokeWidth={1.5} />
              {unread > 0 && <span className="absolute -top-1.5 -right-2 bg-accent px-1 text-[0.6rem] font-semibold text-accent-foreground">{unread}</span>}
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
