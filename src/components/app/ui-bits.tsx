import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { signedUrlQuery } from "@/lib/queries";
import { User } from "lucide-react";

export function PageHeader({ eyebrow, title, children, description }: { eyebrow?: string; title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-4xl leading-none sm:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

const tones: Record<string, string> = {
  neutral: "border-border text-muted-foreground",
  ok: "border-success/40 text-success bg-success/5",
  warn: "border-warning/50 text-foreground bg-warning/10",
  bad: "border-destructive/40 text-destructive bg-destructive/5",
  accent: "border-accent/40 text-accent bg-accent/5",
  ink: "border-primary bg-primary text-primary-foreground",
};
export function Tag({ tone = "neutral", children, className }: { tone?: keyof typeof tones | string; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center border px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-[0.14em]", tones[tone] ?? tones["neutral"], className)}>
      {children}
    </span>
  );
}

export function statusTone(s: string) {
  if (["aprovado", "confirmado", "contratado", "selecionado", "pago", "realizado", "disponivel"].includes(s)) return "ok";
  if (["pendente", "ajustes", "aguardando_resposta", "convite_recebido", "aguardando_confirmacao", "aguardando_pagamento", "pre_booking", "info_solicitada", "inscrito"].includes(s)) return "warn";
  if (["reprovado", "cancelado", "indisponivel"].includes(s)) return "bad";
  if (["pre_selecionado", "reserva", "aberto", "inscricoes_abertas", "em_selecao"].includes(s)) return "accent";
  return "neutral";
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border border-dashed border-border px-6 py-14 text-center">
      <p className="font-display text-2xl">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function SignedImage({ path, alt, className }: { path: string | null | undefined; alt: string; className?: string }) {
  const { data } = useQuery(signedUrlQuery("model-media", path));
  if (!path || !data)
    return (
      <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
        <User className="size-8" strokeWidth={1} />
      </div>
    );
  return <img src={data} alt={alt} className={cn("object-cover", className)} loading="lazy" />;
}

export function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: string | undefined; error?: string | undefined }) {
  return (
    <label className="block space-y-1.5">
      <span className="eyebrow block">{label}</span>
      {children}
      {hint && !error && <span className="block text-xs text-muted-foreground">{hint}</span>}
      {error && <span className="block text-xs text-destructive">{error}</span>}
    </label>
  );
}

export const selectClass =
  "flex h-9 w-full border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring";

export function Restricted() {
  return <EmptyState title="Acesso restrito">Esta área é exclusiva da equipe da May Company.</EmptyState>;
}

export function DemoTag({ show }: { show: boolean | null | undefined }) {
  return show ? <Tag tone="warn">Demonstração</Tag> : null;
}
