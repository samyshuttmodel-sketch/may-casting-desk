import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "booker" | "model";
export type SessionInfo = { userId: string; email: string; role: Role; isStaff: boolean };

export async function loadSession(): Promise<SessionInfo | null> {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  const r = (roles ?? []).map((x) => x.role);
  const role: Role = r.includes("admin") ? "admin" : r.includes("booker") ? "booker" : "model";
  return { userId: user.id, email: user.email ?? "", role, isStaff: role !== "model" };
}
