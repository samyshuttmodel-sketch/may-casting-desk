import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET") return new Response("Method not allowed", { status: 405, headers: cors });

  const token = new URL(req.url).searchParams.get("token") ?? "";
  if (!/^[A-Za-z0-9_-]{40,100}$/.test(token)) {
    return Response.json({ error: "Portfólio indisponível." }, { status: 404, headers: cors });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SECRET_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return Response.json({ error: "Serviço indisponível." }, { status: 503, headers: cors });
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const tokenHash = await sha256(token);
  const { data: share, error } = await admin
    .from("model_portfolio_shares")
    .select("id, model_id, expires_at, revoked_at, models!inner(id, artistic_name, full_name, bio, status, birth_date, guardian_consent, guardian_consent_at, minor_reviewed, data_consent, data_consent_at)")
    .eq("token_hash", tokenHash)
    .is("revoked_at", null)
    .maybeSingle();

  if (error || !share) {
    return Response.json({ error: "Portfólio indisponível." }, { status: 404, headers: cors });
  }
  if (share.expires_at && new Date(share.expires_at).getTime() <= Date.now()) {
    return Response.json({ error: "Este link expirou." }, { status: 410, headers: cors });
  }

  const model = Array.isArray(share.models) ? share.models[0] : share.models;
  if (!model || model.status !== "aprovado" || !model.data_consent || !model.data_consent_at) {
    return Response.json({ error: "Portfólio indisponível." }, { status: 404, headers: cors });
  }
  const birthDate = model.birth_date ? new Date(model.birth_date + "T00:00:00Z") : null;
  let age = 99;
  if (birthDate) {
    const now = new Date();
    age = now.getUTCFullYear() - birthDate.getUTCFullYear();
    if (now.getUTCMonth() < birthDate.getUTCMonth() ||
      (now.getUTCMonth() === birthDate.getUTCMonth() && now.getUTCDate() < birthDate.getUTCDate())) age--;
  }
  if (age < 18 && (!model.guardian_consent || !model.guardian_consent_at || !model.minor_reviewed)) {
    return Response.json({ error: "Portfólio indisponível." }, { status: 404, headers: cors });
  }

  const { data: selected, error: mediaError } = await admin
    .from("model_portfolio_share_media")
    .select("sort_order, model_media!inner(id, kind, path)")
    .eq("share_id", share.id)
    .order("sort_order", { ascending: true });
  if (mediaError) {
    return Response.json({ error: "Não foi possível carregar o portfólio." }, { status: 503, headers: cors });
  }

  const media = [];
  for (const item of selected ?? []) {
    const file = Array.isArray(item.model_media) ? item.model_media[0] : item.model_media;
    if (!file || file.kind === "composite" || file.path.toLowerCase().endsWith(".pdf")) continue;
    const { data: signed, error: signError } = await admin.storage.from("model-media").createSignedUrl(file.path, 90);
    if (!signError && signed?.signedUrl) media.push({ kind: file.kind, url: signed.signedUrl });
  }

  // Explicit allowlist only: no measurements, birth date, contact details, documents, or staff notes.
  return Response.json({
    portfolio: {
      displayName: model.artistic_name || model.full_name,
      bio: model.bio,
      media,
    },
  }, { headers: { ...cors, "Cache-Control": "no-store, private" } });
});
