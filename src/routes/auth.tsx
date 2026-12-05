import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/app/ui-bits";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signup" } => (s["mode"] === "signup" ? { mode: "signup" } : {}),
  head: () => ({
    meta: [
      { title: "Entrar — MAY CASTING DESK" },
      { name: "description", content: "Acesse ou crie sua conta no MAY CASTING DESK." },
      { property: "og:title", content: "Entrar — MAY CASTING DESK" },
      { property: "og:description", content: "Acesse ou crie sua conta no MAY CASTING DESK." },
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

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
        const { data, error } = await supabase.auth.signUp({ ...parsed.data, options: { emailRedirectTo: window.location.origin + "/painel" } });
        if (error) throw error;
        if (!data.session) setSent(true);
        else navigate({ to: "/painel" });
      } else {
        const { error } = await supabase.auth.signInWithPassword(parsed.data);
        if (error) throw error;
        navigate({ to: "/painel" });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(msg.includes("Invalid login") ? "E-mail ou senha incorretos." : msg);
    } finally {
      setBusy(false);
    }
  }

  async function requestPasswordReset(e: React.FormEvent) {
    e.preventDefault();
    const validEmail = z.string().trim().email("Informe um e-mail válido").safeParse(email);
    if (!validEmail.success) {
      setErrors({ email: validEmail.error.issues[0]?.message ?? "E-mail inválido" });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(validEmail.data, {
        redirectTo: window.location.origin + "/auth",
      });
      if (error) throw error;
      setResetSent(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível solicitar a redefinição.");
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("A nova senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("As senhas não coincidem.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      await supabase.auth.signOut();
      toast.success("Senha atualizada. Entre com sua nova senha.");
      setRecovering(false);
      setNewPassword("");
      setConfirmPassword("");
      setForgot(false);
      setMode("signin");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível atualizar a senha.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin + "/auth",
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      navigate({ to: "/painel" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado";
      toast.error("Não foi possível entrar com Google: " + message);
    }
  }

  const title = recovering ? "Criar nova senha" : forgot ? "Recuperar senha" : mode === "signup" ? "Criar conta" : "Entrar";

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden flex-col justify-between bg-primary p-10 text-primary-foreground md:flex">
        <span className="font-display text-xl tracking-[0.18em]">MAY</span>
        <p className="font-display text-5xl leading-tight">Casting<br />Desk</p>
        <p className="text-xs opacity-70">Seus documentos ficam em armazenamento privado e só a equipe autorizada pode abri-los.</p>
      </div>
      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <p className="eyebrow mb-2">May Company · Acesso</p>
          <h1 className="mb-8 text-4xl">{title}</h1>
          {recovering ? (
            <form onSubmit={updatePassword} className="space-y-5">
              <Field label="Nova senha"><Input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} required /></Field>
              <Field label="Confirmar nova senha"><Input type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} minLength={8} required /></Field>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? "Atualizando…" : "Salvar nova senha"}</Button>
            </form>
          ) : forgot ? (
            resetSent ? (
              <div className="border border-border p-5 text-sm">Se houver uma conta associada a <strong>{email}</strong>, enviaremos um link para redefinir a senha. Verifique também a caixa de spam.</div>
            ) : (
              <form onSubmit={requestPasswordReset} className="space-y-5">
                <Field label="E-mail" error={errors["email"]}><Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
                <Button type="submit" className="w-full" disabled={busy}>{busy ? "Enviando…" : "Enviar link de recuperação"}</Button>
              </form>
            )
          ) : sent ? (
            <div className="border border-border p-5 text-sm">Enviamos um link de confirmação para <strong>{email}</strong>. Abra seu e-mail para ativar a conta e depois entre aqui.</div>
          ) : (
            <form onSubmit={submit} className="space-y-5" noValidate>
              <Field label="E-mail" error={errors["email"]}>
                <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label="Senha" error={errors["password"]}>
                <Input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? "Aguarde…" : mode === "signup" ? "Criar conta" : "Entrar"}</Button>
              {mode === "signin" && <button type="button" className="w-full text-sm text-muted-foreground underline-offset-4 hover:underline" onClick={() => { setForgot(true); setResetSent(false); setErrors({}); }}>Esqueci minha senha</button>}
              <Button type="button" variant="outline" className="w-full border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] hover:bg-[#FFFFFF]" onClick={google}>
                <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                Continuar com Google
              </Button>
            </form>
          )}
          <div className="mt-6 flex flex-wrap gap-4 text-sm text-muted-foreground">
            {(forgot || recovering) ? (
              <button type="button" className="underline-offset-4 hover:underline" onClick={() => { setForgot(false); setRecovering(false); setResetSent(false); }}>Voltar para entrar</button>
            ) : (
              <button type="button" className="underline-offset-4 hover:underline" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setSent(false); setErrors({}); }}>
                {mode === "signup" ? "Já tenho conta — entrar" : "Sou modelo e quero me cadastrar"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
