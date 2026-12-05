import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });

  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const authHeader = req.headers.get("Authorization");
  if (!url || !publishableKey || !service || !authHeader) {
    return Response.json({ error: "Não autorizado." }, { status: 401, headers: cors });
  }

  const userClient = createClient(url, publishableKey, { global: { headers: { Authorization: authHeader } } });
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth.user) return Response.json({ error: "Não autorizado." }, { status: 401, headers: cors });

  const { data: staff, error: roleError } = await userClient.rpc("is_staff", { _user_id: auth.user.id });
  if (roleError || !staff) return Response.json({ error: "Acesso restrito à equipe." }, { status: 403, headers: cors });

  const admin = createClient(url, service, { auth: { persistSession: false } });
  let body: { action?: string; modelId?: string; shareId?: string; mediaIds?: string[]; expiresAt?: string | null };
  try { body = await req.json(); } catch { return Response.json({ error: "Requisição inválida." }, { status: 400, headers: cors }); }

  if (body.action === "create") {
    if (!body.modelId || !Array.isArray(body.mediaIds) || body.mediaIds.length === 0) {
      return Response.json({ error: "Selecione o modelo e ao menos uma mídia." }, { status: 400, headers: cors });
    }
    const { data: model, error: modelError } = await admin.from("models")
      .select("id,status,birth_date,guardian_consent,guardian_consent_at,minor_reviewed,data_consent,data_consent_at")
      .eq("id", body.modelId).maybeSingle();
    if (modelError || !model || model.status !== "aprovado" || !model.data_consent || !model.data_consent_at) {
      return Response.json({ error: "O cadastro precisa estar aprovado e com consentimento de dados." }, { status: 400, headers: cors });
    }
    if (model.birth_date) {
      const dob = new Date(model.birth_date + "T00:00:00Z");
      const now = new Date();
      let age = now.getUTCFullYear() - dob.getUTCFullYear();
      if (now.getUTCMonth() < dob.getUTCMonth() || (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate())) age--;
      if (age < 18 && (!model.guardian_consent || !model.guardian_consent_at || !model.minor_reviewed)) {
        return Response.json({ error: "Menores exigem consentimento registrado do responsável e revisão da equipe." }, { status: 403, headers: cors });
      }
    }
    const { data: media, error: mediaError } = await admin.from("model_media")
      .select("id,kind,path").eq("model_id", body.modelId).in("id", body.mediaIds);
    if (mediaError || !media || media.length !== new Set(body.mediaIds).size ||
      media.some((m) => m.kind === "composite" || m.path.toLowerCase().endsWith(".pdf"))) {
      return Response.json({ error: "A seleção contém arquivos inválidos ou não compartilháveis." }, { status: 400, headers: cors });
    }
    let expiresAt: string | null = null;
    if (body.expiresAt) {
      const parsed = new Date(body.expiresAt);
      if (!Number.isFinite(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        return Response.json({ error: "A validade do link é inválida." }, { status: 400, headers: cors });
      }
      expiresAt = parsed.toISOString();
    }
    const token = randomToken();
    const { data: share, error: insertError } = await admin.from("model_portfolio_shares").insert({
      model_id: body.modelId, token_hash: await sha256(token), expires_at: expiresAt, created_by: auth.user.id,
    }).select("id").single();
    if (insertError || !share) return Response.json({ error: "Não foi possível criar o link." }, { status: 500, headers: cors });
    const rows = media.map((m, index) => ({ share_id: share.id, media_id: m.id, sort_order: index }));
    const { error: selectionError } = await admin.from("model_portfolio_share_media").insert(rows);
    if (selectionError) {
      await admin.from("model_portfolio_shares").delete().eq("id", share.id);
      return Response.json({ error: "Não foi possível salvar as mídias selecionadas." }, { status: 500, headers: cors });
    }
    return Response.json({ shareId: share.id, token, expiresAt }, { headers: { ...cors, "Cache-Control": "no-store" } });
  }

  if (body.action === "revoke") {
    if (!body.shareId) return Response.json({ error: "Link não informado." }, { status: 400, headers: cors });
    const { error } = await admin.from("model_portfolio_shares").update({ revoked_at: new Date().toISOString() })
      .eq("id", body.shareId).is("revoked_at", null);
    if (error) return Response.json({ error: "Não foi possível revogar o link." }, { status: 500, headers: cors });
    return Response.json({ revoked: true }, { headers: cors });
  }

  return Response.json({ error: "Ação inválida." }, { status: 400, headers: cors });
});
