import { isMinor } from "@/lib/model-utils";

export type PortfolioModelLike = {
  status: string;
  data_consent: boolean;
  data_consent_at: string | null;
  birth_date: string | null;
  guardian_consent: boolean;
  guardian_consent_at: string | null;
  minor_reviewed: boolean;
};

/** Returns a blocking reason (internal, staff-only) or null when a link may be created. */
export function portfolioBlockReason(m: PortfolioModelLike, today = new Date()): string | null {
  if (m.status !== "aprovado") return "Somente modelos aprovados podem ter portfólio compartilhado.";
  if (!m.data_consent || !m.data_consent_at) return "O modelo ainda não possui autorização de uso de dados registrada com data.";
  if (isMinor(m.birth_date, today) && (!m.guardian_consent || !m.guardian_consent_at || !m.minor_reviewed))
    return "Menor de idade: é preciso consentimento registrado do responsável e revisão da equipe antes de compartilhar.";
  return null;
}

/** Only photos/videos are shareable; never composite or PDFs. */
export function isShareableMedia(m: { kind: string; path: string }) {
  return m.kind !== "composite" && !m.path.toLowerCase().endsWith(".pdf");
}

export function shareState(s: { revoked_at: string | null; expires_at: string | null }, now = Date.now()) {
  if (s.revoked_at) return "revogado" as const;
  if (s.expires_at && new Date(s.expires_at).getTime() <= now) return "expirado" as const;
  return "ativo" as const;
}

/** Converts a yyyy-mm-dd date input into end-of-day ISO, or null. */
export function expiryFromDateInput(v: string): string | null {
  if (!v) return null;
  const d = new Date(`${v}T23:59:59`);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}

export function portfolioUrl(origin: string, token: string) {
  return `${origin}/portfolio/${encodeURIComponent(token)}`;
}

export type PublicPortfolio = { displayName: string; bio: string | null; media: { kind: string; url: string }[] };

export type PublicResult = { ok: true; portfolio: PublicPortfolio } | { ok: false; reason: "expirado" | "indisponivel" };

export async function fetchPublicPortfolio(token: string, fetcher: typeof fetch = fetch): Promise<PublicResult> {
  const base = import.meta.env["VITE_SUPABASE_URL"] as string;
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string;
  try {
    const res = await fetcher(`${base}/functions/v1/public-model-portfolio?token=${encodeURIComponent(token)}`, {
      method: "GET",
      headers: { apikey: key },
      cache: "no-store",
    });
    if (res.status === 410) return { ok: false, reason: "expirado" };
    if (!res.ok) return { ok: false, reason: "indisponivel" };
    const body = (await res.json()) as { portfolio?: PublicPortfolio };
    const p = body.portfolio;
    if (!p || typeof p.displayName !== "string") return { ok: false, reason: "indisponivel" };
    return {
      ok: true,
      portfolio: {
        displayName: p.displayName,
        bio: typeof p.bio === "string" ? p.bio : null,
        media: (Array.isArray(p.media) ? p.media : []).filter((x) => typeof x?.url === "string").map((x) => ({ kind: String(x.kind), url: x.url })),
      },
    };
  } catch {
    return { ok: false, reason: "indisponivel" };
  }
}
