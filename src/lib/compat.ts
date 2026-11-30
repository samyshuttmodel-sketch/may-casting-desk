import type { Casting, Model } from "./queries";
import { calcAge } from "./model-utils";

/** Retorna true quando o modelo atende aos requisitos objetivos do casting (ausência de requisito = atende). */
export function isCompatible(c: Pick<Casting, "age_min" | "age_max" | "height_min" | "height_max" | "gender_req" | "categories">, m: Pick<Model, "birth_date" | "height_cm" | "gender" | "categories">) {
  const age = calcAge(m.birth_date);
  if (c.age_min != null && (age == null || age < c.age_min)) return false;
  if (c.age_max != null && (age == null || age > c.age_max)) return false;
  if (c.height_min != null && (m.height_cm == null || m.height_cm < c.height_min)) return false;
  if (c.height_max != null && (m.height_cm == null || m.height_cm > c.height_max)) return false;
  if (c.gender_req && m.gender && c.gender_req !== m.gender) return false;
  if (c.categories.length > 0 && !c.categories.some((x) => m.categories.includes(x))) return false;
  return true;
}
