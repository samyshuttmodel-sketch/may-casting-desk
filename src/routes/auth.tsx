import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/app/ui-bits";

// Use the current published Lovable hostname for email and OAuth callbacks.
const AUTH_CALLBACK_ORIGIN = "https://mayagency.lovable.app";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup"; next?: string } => ({
    ...(s["mode"] === "signup" ? { mode: "signup" as const } : {}),
    ...(typeof s["next"] === "string" && s["next"].startsWith("/castings/") && new RegExp("^[0-9a-f-]{36}$", "i").test(s["next"].slice(10)) ? { next: s["next"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Entrar — May Company" },
      { name: "description", content: "Acesse ou crie sua conta no May Company." },
      { property: "og:title", content: "Entrar — May Company" },
      { property: "og:description", content: "Acesse ou crie sua conta no May Company." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const schema = z.object({
  email: z.string().trim().email("E-mail inválido").max(255),
  password: z.string().min(8, "Mínimo de 8 caracteres").max(72),
});

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">(search.mode === "signup" ? "signup" : "signin");
  const destination = search.next ?? "/painel";
  const goNext = () => navigate({ to: destination as any });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) goNext(); });
  }, [navigate, destination]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ ...parsed.data, options: { emailRedirectTo: AUTH_CALLBACK_ORIGIN + destination } });
        if (error) throw error;
        if (!data.session) setSent(true);
        else goNext();
      } else {
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) throw error;
        goNext();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(msg.includes("Invalid login") ? "E-mail ou senha incorretos." : msg);
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: AUTH_CALLBACK_ORIGIN + destination,
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      goNext();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error("Não foi possível entrar com Google: " + message);
    }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground md:flex">
        <img src="/may-company-logo.svg" alt="May Company — Agência, Produção e Booking" className="w-56" />
        <p className="font-display text-3xl leading-tight tracking-[0.12em]">AGÊNCIA<br />PRODUÇÃO<br />BOOKING</p>
        <p className="text-xs opacity-70">Seus documentos ficam em armazenamento privado e só a equipe autorizada pode abri-los.</p>
      </div>
      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <p className="eyebrow mb-2">{mode === "signup" ? "Cadastro de modelo" : "Acesso"}</p>
          <h1 className="mb-8 text-4xl">{mode === "signup" ? "Criar conta" : "Entrar"}</h1>
          {sent ? (
            <div className="border border-border p-5 text-sm">
              Enviamos um link de confirmação para <strong>{email}</strong>. Abra seu e-mail para ativar a conta e depois entre aqui.
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5" noValidate>
              <Field label="E-mail" error={errors["email"]}>
                <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label="Senha" error={errors["password"]}>
                <Input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? "Aguarde…" : mode === "signup" ? "Criar conta" : "Entrar"}</Button>
              <Button type="button" variant="outline" className="w-full border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] hover:bg-[#FFFFFF]" onClick={google}>
                <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                Continuar com Google
              </Button>
            </form>
          )}
          <button type="button" className="mt-6 text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setSent(false); }}>
            {mode === "signup" ? "Já tenho conta — entrar" : "Sou modelo e quero me cadastrar"}
          </button>
        </div>
      </div>
    </div>
  );
}
