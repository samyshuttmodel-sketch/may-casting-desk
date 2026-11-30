import { describe, it, expect } from "vitest";
import { calcAge, isMinor, commission } from "@/lib/model-utils";

describe("idade", () => {
  it("calcula idade antes e depois do aniversário", () => {
    const today = new Date(2026, 10, 30);
    expect(calcAge("2000-11-30", today)).toBe(26);
    expect(calcAge("2000-12-01", today)).toBe(25);
  });
  it("marca menor de 18", () => {
    const today = new Date(2026, 10, 30);
    expect(isMinor("2008-12-01", today)).toBe(true);
    expect(isMinor("2008-11-30", today)).toBe(false);
  });
});
describe("comissão", () => {
  it("30% agência / 70% modelo", () => {
    expect(commission(1000, 30)).toEqual({ agency: 300, net: 700 });
  });
  it("percentual editável", () => {
    expect(commission(2500, 20)).toEqual({ agency: 500, net: 2000 });
  });
});

import { isCompatible } from "@/lib/compat";
describe("compatibilidade de casting", () => {
  const base = { age_min: null, age_max: null, height_min: null, height_max: null, gender_req: null, categories: [] as string[] };
  const m = { birth_date: "2000-01-01", height_cm: 175, gender: "feminino", categories: ["fashion"] };
  it("altura mínima", () => {
    expect(isCompatible({ ...base, height_min: 178 }, m)).toBe(false);
    expect(isCompatible({ ...base, height_min: 170 }, m)).toBe(true);
  });
  it("categoria", () => {
    expect(isCompatible({ ...base, categories: ["kids"] }, m)).toBe(false);
    expect(isCompatible({ ...base, categories: ["kids", "fashion"] }, m)).toBe(true);
  });
});
