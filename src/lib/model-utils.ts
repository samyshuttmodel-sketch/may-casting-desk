export function calcAge(birth: string | null | undefined, today = new Date()): number | null {
  if (!birth) return null;
  const [y, m, d] = birth.split("-").map(Number);
  if (!y || !m || !d) return null;
  let age = today.getFullYear() - y;
  const mm = today.getMonth() + 1;
  if (mm < m || (mm === m && today.getDate() < d)) age--;
  return age;
}

export function isMinor(birth: string | null | undefined, today = new Date()) {
  const a = calcAge(birth, today);
  return a !== null && a < 18;
}

export function commission(fee: number, pct: number) {
  const agency = Math.round(fee * pct) / 100;
  return { agency, net: Math.round((fee - agency) * 100) / 100 };
}

type ProfileLike = {
  full_name?: string | null; artistic_name?: string | null; birth_date?: string | null; height_cm?: number | null;
  bust_cm?: number | null; waist_cm?: number | null; hips_cm?: number | null; dress_size?: string | null;
  shoe_size?: string | null; city?: string | null; state?: string | null; instagram?: string | null;
  whatsapp?: string | null; avatar_path?: string | null; categories?: string[] | null;
};
export function profileCompleteness(m: ProfileLike, mediaKinds: string[] = []) {
  const fields: (keyof ProfileLike)[] = ["full_name", "artistic_name", "birth_date", "height_cm", "bust_cm", "waist_cm", "hips_cm", "dress_size", "shoe_size", "city", "state", "instagram", "whatsapp", "avatar_path"];
  const filled = fields.filter((f) => m[f] !== null && m[f] !== undefined && m[f] !== "").length + ((m.categories?.length ?? 0) > 0 ? 1 : 0);
  const mediaNeeded = ["polaroid", "profissional", "composite"];
  const mediaFilled = mediaNeeded.filter((k) => mediaKinds.includes(k)).length;
  const total = fields.length + 1 + mediaNeeded.length;
  return { pct: Math.round(((filled + mediaFilled) / total) * 100), missingMedia: mediaNeeded.filter((k) => !mediaKinds.includes(k)) };
}

export const brl = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const fmtDate = (d: string | null | undefined) => {
  if (!d) return "—";
  const [y, m, day] = d.slice(0, 10).split("-");
  return `${day}/${m}/${y}`;
};
