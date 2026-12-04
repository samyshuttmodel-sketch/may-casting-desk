import { describe, it, expect, vi } from "vitest";
import { portfolioBlockReason, isShareableMedia, shareState, fetchPublicPortfolio, portfolioUrl } from "@/lib/portfolio";

const today = new Date(2026, 11, 4);
const adult = { status: "aprovado", data_consent: true, data_consent_at: "2026-01-01T12:00:00Z", birth_date: "1995-01-01", guardian_consent: false, guardian_consent_at: null, minor_reviewed: false };
const minor = { ...adult, birth_date: "2012-01-01" };

describe("bloqueio de criação de portfólio", () => {
  it("adulto aprovado pode", () => expect(portfolioBlockReason(adult, today)).toBeNull());
  it("sem data da autorização bloqueia", () => expect(portfolioBlockReason({ ...adult, data_consent_at: null }, today)).toMatch(/data/));
  it("não aprovado bloqueia", () => expect(portfolioBlockReason({ ...adult, status: "pendente" }, today)).not.toBeNull());
  it("menor sem consentimento bloqueia", () => expect(portfolioBlockReason(minor, today)).toMatch(/Menor/));
  it("menor sem data de consentimento bloqueia", () =>
    expect(portfolioBlockReason({ ...minor, guardian_consent: true, minor_reviewed: true }, today)).toMatch(/Menor/));
  it("menor sem revisão bloqueia", () =>
    expect(portfolioBlockReason({ ...minor, guardian_consent: true, guardian_consent_at: "2026-01-01T00:00:00Z" }, today)).toMatch(/Menor/));
  it("menor completo pode", () =>
    expect(portfolioBlockReason({ ...minor, guardian_consent: true, guardian_consent_at: "2026-01-01T00:00:00Z", minor_reviewed: true }, today)).toBeNull());
});

describe("mídias compartilháveis", () => {
  it("exclui composite e PDF", () => {
    expect(isShareableMedia({ kind: "composite", path: "a.jpg" })).toBe(false);
    expect(isShareableMedia({ kind: "profissional", path: "a.PDF" })).toBe(false);
    expect(isShareableMedia({ kind: "polaroid", path: "a.jpg" })).toBe(true);
  });
});

describe("estado do link", () => {
  it("revogado, expirado e ativo", () => {
    const now = Date.parse("2026-12-04T00:00:00Z");
    expect(shareState({ revoked_at: "2026-01-01", expires_at: null }, now)).toBe("revogado");
    expect(shareState({ revoked_at: null, expires_at: "2026-12-01T00:00:00Z" }, now)).toBe("expirado");
    expect(shareState({ revoked_at: null, expires_at: null }, now)).toBe("ativo");
  });
  it("monta URL pública", () => expect(portfolioUrl("https://x.app", "abc_-1")).toBe("https://x.app/portfolio/abc_-1"));
});

describe("página pública", () => {
  const res = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));
  it("410 vira expirado", async () => expect(await fetchPublicPortfolio("t", vi.fn(() => res(410, {})) as never)).toEqual({ ok: false, reason: "expirado" }));
  it("404 vira indisponível", async () => expect(await fetchPublicPortfolio("t", vi.fn(() => res(404, {})) as never)).toEqual({ ok: false, reason: "indisponivel" }));
  it("só repassa displayName, bio e mídias", async () => {
    const r = await fetchPublicPortfolio("t", vi.fn(() => res(200, { portfolio: { displayName: "Ana", bio: "b", media: [{ kind: "polaroid", url: "u" }], birth_date: "x" } })) as never);
    expect(r).toEqual({ ok: true, portfolio: { displayName: "Ana", bio: "b", media: [{ kind: "polaroid", url: "u" }] } });
  });
});
