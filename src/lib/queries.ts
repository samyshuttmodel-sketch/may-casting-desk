import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Model = Tables<"models">;
export type Casting = Tables<"castings">;
export type Participant = Tables<"casting_participants">;
export type Booking = Tables<"bookings">;
export type Notification = Tables<"notifications">;

function must<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export const myModelQuery = (userId: string) =>
  queryOptions({
    queryKey: ["my-model", userId],
    queryFn: async (): Promise<Model | null> => must(await supabase.from("models").select("*").eq("user_id", userId).maybeSingle()),
  });

export const modelsQuery = () =>
  queryOptions({
    queryKey: ["models"],
    queryFn: async () => must(await supabase.from("models").select("*").order("created_at", { ascending: false })) ?? [],
  });

export const modelQuery = (id: string) =>
  queryOptions({
    queryKey: ["model", id],
    queryFn: async () => must(await supabase.from("models").select("*").eq("id", id).maybeSingle()),
  });

export const mediaQuery = (modelId: string) =>
  queryOptions({
    queryKey: ["media", modelId],
    queryFn: async () => must(await supabase.from("model_media").select("*").eq("model_id", modelId).order("created_at")) ?? [],
  });

export const docsQuery = (modelId: string) =>
  queryOptions({
    queryKey: ["docs", modelId],
    queryFn: async () => must(await supabase.from("model_documents").select("*").eq("model_id", modelId).order("created_at")) ?? [],
  });

export const allDocsQuery = () =>
  queryOptions({
    queryKey: ["docs-all"],
    queryFn: async () => must(await supabase.from("model_documents").select("id, model_id, kind, status, created_at")) ?? [],
  });

export const favoritesQuery = (userId: string) =>
  queryOptions({
    queryKey: ["favorites", userId],
    queryFn: async () => (must(await supabase.from("model_favorites").select("model_id").eq("user_id", userId)) ?? []).map((f) => f.model_id),
  });

export const castingsQuery = () =>
  queryOptions({
    queryKey: ["castings"],
    queryFn: async () => must(await supabase.from("castings").select("*").order("created_at", { ascending: false })) ?? [],
  });

export const castingQuery = (id: string) =>
  queryOptions({
    queryKey: ["casting", id],
    queryFn: async (): Promise<Casting | null> => {
      // First use the normal RLS-protected query. If the casting is shared
      // externally, an authenticated recipient may not have a participant row
      // yet, so use the narrowly scoped invite lookup for this exact UUID.
      const visible = must(await supabase.from("castings").select("*").eq("id", id).maybeSingle());
      if (visible) return visible;

      const inviteLookup = supabase.rpc as unknown as (
        name: string,
        args: { _casting_id: string },
      ) => Promise<{ data: Casting[] | null; error: { message: string } | null }>;
      const shared = await inviteLookup("get_casting_for_invite", { _casting_id: id });
      if (shared.error) throw new Error(shared.error.message);
      return shared.data?.[0] ?? null;
    },
  });

export const participantsQuery = (castingId: string) =>
  queryOptions({
    queryKey: ["participants", castingId],
    queryFn: async () =>
      must(await supabase.from("casting_participants").select("*, models(*)").eq("casting_id", castingId).order("created_at")) ?? [],
  });

export const allParticipantsQuery = () =>
  queryOptions({
    queryKey: ["participants-all"],
    queryFn: async () =>
      must(await supabase.from("casting_participants").select("id, casting_id, model_id, status, source, created_at, castings(title, event_date, deadline, status)")) ?? [],
  });

type VisibleBookingRpc = (name: string, args: { _booking_id: string | null }) => Promise<{ data: Booking[] | null; error: { message: string } | null }>;

async function fetchVisibleBookings(bookingId: string | null = null): Promise<Booking[]> {
  const rpc = supabase.rpc as unknown as VisibleBookingRpc;
  const result = await rpc("get_visible_bookings", { _booking_id: bookingId });
  if (result.error) throw new Error(result.error.message);
  return result.data ?? [];
}

export const bookingsQuery = () =>
  queryOptions({
    queryKey: ["bookings"],
    queryFn: () => fetchVisibleBookings(),
  });

export const bookingQuery = (id: string) =>
  queryOptions({
    queryKey: ["booking", id],
    queryFn: async () => (await fetchVisibleBookings(id))[0] ?? null,
  });

export const notificationsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["notifications", userId],
    queryFn: async () =>
      must(await supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(200)) ?? [],
  });

export const templatesQuery = () =>
  queryOptions({
    queryKey: ["templates"],
    queryFn: async () => must(await supabase.from("message_templates").select("*").order("kind")) ?? [],
  });

export async function signedUrl(bucket: string, path: string, ttl = 120) {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, ttl);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

export const signedUrlQuery = (bucket: string, path: string | null | undefined) =>
  queryOptions({
    queryKey: ["signed", bucket, path],
    queryFn: async () => (path ? signedUrl(bucket, path, 600) : null),
    staleTime: 5 * 60 * 1000,
  });

export function safeFileName(name: string) {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
}
