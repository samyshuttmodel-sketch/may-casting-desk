import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Casting } from "@/lib/queries";
import { CASTING_STATUS, JOB_TYPES, MODEL_CATEGORIES } from "@/lib/constants";
import { Field, selectClass } from "./ui-bits";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const optStr = (n: number) => z.string().trim().max(n).transform((v) => (v === "" ? null : v));
const optInt = (min: number, max: number) =>
  z.string().trim().transform((v, ctx) => {
    if (v === "") return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < min || n > max) { ctx.addIssue({ code: "custom", message: `Entre ${min} e ${max}` }); return z.NEVER; }
    return n;
  });
const schema = z.object({
  title: z.string().trim().min(3, "Mínimo 3 caracteres").max(140),
  client: optStr(120), brand: optStr(120), producer: optStr(120), job_type: z.string(),
  description: optStr(3000), desired_profile: optStr(1500), gender_req: optStr(20),
  age_min: optInt(0, 99), age_max: optInt(0, 99), height_min: optInt(80, 230), height_max: optInt(80, 230),
  dress_size: optStr(10), city: optStr(80), location: optStr(200), event_date: optStr(10), event_time: optStr(40),
  fee: z.string().trim().transform((v, ctx) => {
    if (v === "") return null;
    const n = Number(v.replace(",", "."));
    if (!Number.isFinite(n) || n < 0) { ctx.addIssue({ code: "custom", message: "Valor inválido" }); return z.NEVER; }
    return n;
  }),
  show_fee: z.boolean(), payment_method: optStr(80), deadline: optStr(10), notes: optStr(2000),
  mode: z.enum(["aberto", "privado"]), status: z.string(),
}).refine((d) => d.age_min == null || d.age_max == null || d.age_min <= d.age_max, { path: ["age_max"], message: "Idade máx. menor que a mín." })
  .refine((d) => d.height_min == null || d.height_max == null || d.height_min <= d.height_max, { path: ["height_max"], message: "Altura máx. menor que a mín." })
  .refine((d) => !d.deadline || !d.event_date || d.deadline <= d.event_date, { path: ["deadline"], message: "Prazo deve ser antes da data do job" });

export function CastingForm({ casting, onSaved }: { casting: Casting | null; onSaved: (id: string) => void }) {
  const qc = useQueryClient();
  const s = (v: string | number | null | undefined) => (v == null ? "" : String(v));
  const [v, setV] = useState({
    title: s(casting?.title), client: s(casting?.client), brand: s(casting?.brand), producer: s(casting?.producer), job_type: casting?.job_type ?? "outros",
    description: s(casting?.description), desired_profile: s(casting?.desired_profile), gender_req: s(casting?.gender_req),
    age_min: s(casting?.age_min), age_max: s(casting?.age_max), height_min: s(casting?.height_min), height_max: s(casting?.height_max),
    dress_size: s(casting?.dress_size), city: s(casting?.city), location: s(casting?.location), event_date: s(casting?.event_date), event_time: s(casting?.event_time),
    fee: s(casting?.fee), payment_method: s(casting?.payment_method), deadline: s(casting?.deadline), notes: s(casting?.notes),
    mode: casting?.mode ?? "aberto", status: casting?.status ?? "rascunho",
  });
  const [showFee, setShowFee] = useState(casting?.show_fee ?? false);
  const [cats, setCats] = useState<string[]>(casting?.categories ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV((p) => ({ ...p, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = schema.safeParse({ ...v, show_fee: showFee });
    if (!r.success) {
      const errs: Record<string, string> = {};
      for (const i of r.error.issues) errs[String(i.path[0])] = i.message;
      setErrors(errs); toast.error("Revise os campos destacados."); return;
    }
    setErrors({});
    setBusy(true);
    const row = { ...r.data, categories: cats, status: r.data.status as Casting["status"] };
    const res = casting
      ? await supabase.from("castings").update(row).eq("id", casting.id).select("id").single()
      : await supabase.from("castings").insert(row).select("id").single();
    setBusy(false);
    if (res.error) { toast.error(res.error.message); return; }
    toast.success(casting ? "Casting atualizado." : "Casting criado.");
    qc.invalidateQueries({ queryKey: ["castings"] });
    qc.invalidateQueries({ queryKey: ["casting", res.data.id] });
    onSaved(res.data.id);
  }

  const F = (k: keyof typeof v, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <Field label={label} error={errors[k]}><Input value={v[k]} onChange={set(k)} {...props} /></Field>
  );
  return (
    <form onSubmit={save} className="space-y-10" noValidate>
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">{F("title", "Título *", { maxLength: 140 })}</div>
        {F("client", "Cliente")}{F("brand", "Marca")}{F("producer", "Produtora")}
        <Field label="Tipo de job"><select className={selectClass} value={v.job_type} onChange={set("job_type")}>{JOB_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="Visibilidade" hint="Aberto: modelos aprovados podem se inscrever. Privado: apenas convidados.">
          <select className={selectClass} value={v.mode} onChange={set("mode")}><option value="aberto">Aberto</option><option value="privado">Privado (só convite)</option></select>
        </Field>
        <Field label="Status"><select className={selectClass} value={v.status} onChange={set("status")}>{Object.entries(CASTING_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <div className="sm:col-span-2"><Field label="Descrição" error={errors["description"]}><Textarea rows={4} value={v.description} onChange={set("description")} maxLength={3000} /></Field></div>
      </section>
      <section className="space-y-4">
        <p className="eyebrow">Perfil desejado</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="Gênero"><select className={selectClass} value={v.gender_req} onChange={set("gender_req")}><option value="">Qualquer</option><option value="feminino">Feminino</option><option value="masculino">Masculino</option><option value="nao_binario">Não binário</option></select></Field>
          {F("age_min", "Idade mín.", { inputMode: "numeric" })}{F("age_max", "Idade máx.", { inputMode: "numeric" })}{F("dress_size", "Manequim")}
          {F("height_min", "Altura mín. (cm)", { inputMode: "numeric" })}{F("height_max", "Altura máx. (cm)", { inputMode: "numeric" })}
        </div>
        <div className="flex flex-wrap gap-2">
          {MODEL_CATEGORIES.map(([k, l]) => (
            <button type="button" key={k} onClick={() => setCats((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))}
              className={cn("border px-3 py-1 text-xs", cats.includes(k) ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{l}</button>
          ))}
        </div>
        <Field label="Observações de perfil"><Textarea rows={2} value={v.desired_profile} onChange={set("desired_profile")} maxLength={1500} /></Field>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        <p className="eyebrow sm:col-span-3">Logística e cachê</p>
        {F("city", "Cidade")}{F("location", "Local")}{F("event_date", "Data do job", { type: "date" })}
        {F("event_time", "Horário")}{F("deadline", "Prazo de inscrição", { type: "date" })}{F("fee", "Cachê (R$)", { inputMode: "decimal" })}
        {F("payment_method", "Forma de pagamento")}
        <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={showFee} onChange={(e) => setShowFee(e.target.checked)} /> Mostrar cachê aos modelos</label>
        <div className="sm:col-span-3"><Field label="Notas internas"><Textarea rows={2} value={v.notes} onChange={set("notes")} maxLength={2000} /></Field></div>
      </section>
      <Button type="submit" disabled={busy}>{busy ? "Salvando…" : casting ? "Salvar alterações" : "Criar casting"}</Button>
    </form>
  );
}
