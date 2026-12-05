import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Model } from "@/lib/queries";
import { safeFileName } from "@/lib/queries";
import { MODEL_CATEGORIES, UF } from "@/lib/constants";
import { calcAge } from "@/lib/model-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, SignedImage, selectClass } from "./ui-bits";
import { cn } from "@/lib/utils";

const optInt = (min: number, max: number) =>
  z.union([z.literal(""), z.coerce.number().int().min(min, `Mín. ${min}`).max(max, `Máx. ${max}`)]).transform((v) => (v === "" ? null : v));
const optStr = (max = 120) => z.string().trim().max(max).transform((v) => (v === "" ? null : v));

const schema = z.object({
  full_name: z.string().trim().min(3, "Informe o nome completo").max(120),
  artistic_name: optStr(80),
  gender: optStr(30),
  birth_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data de nascimento"),
  height_cm: optInt(50, 230),
  bust_cm: optInt(30, 200), waist_cm: optInt(30, 200), hips_cm: optInt(30, 200),
  dress_size: optStr(10), shoe_size: optStr(10),
  city: optStr(80), state: optStr(2),
  instagram: z.string().trim().max(60).regex(/^@?[A-Za-z0-9._]*$/, "Use apenas o @usuário").transform((v) => (v === "" ? null : v.replace(/^@?/, "@"))),
  whatsapp: z.string().trim().max(20).regex(/^[0-9 ()+-]*$/, "Apenas números").transform((v) => (v === "" ? null : v)),
  bio: optStr(1000),
  availability: z.string(),
  guardian_name: optStr(120), guardian_phone: optStr(20), guardian_relation: optStr(40),
  guardian_consent: z.boolean(),
  guardian_consent_date: z.string(),
  data_consent: z.boolean(),
  data_consent_date: z.string(),
});

type Props = { model: Model | null; mode: "self" | "staff"; userId?: string; onSaved: (id: string) => void };

export function ModelForm({ model, mode, userId, onSaved }: Props) {
  const qc = useQueryClient();
  const [v, setV] = useState({
    full_name: model?.full_name ?? "", artistic_name: model?.artistic_name ?? "", gender: model?.gender ?? "",
    birth_date: model?.birth_date ?? "", height_cm: String(model?.height_cm ?? ""), bust_cm: String(model?.bust_cm ?? ""),
    waist_cm: String(model?.waist_cm ?? ""), hips_cm: String(model?.hips_cm ?? ""), dress_size: model?.dress_size ?? "",
    shoe_size: model?.shoe_size ?? "", city: model?.city ?? "", state: model?.state ?? "", instagram: model?.instagram ?? "",
    whatsapp: model?.whatsapp ?? "", bio: model?.bio ?? "", availability: model?.availability ?? "disponivel",
    guardian_name: model?.guardian_name ?? "", guardian_phone: model?.guardian_phone ?? "", guardian_relation: model?.guardian_relation ?? "",
    guardian_consent: model?.guardian_consent ?? false, guardian_consent_date: model?.guardian_consent_at?.slice(0, 10) ?? "", minor_reviewed: model?.minor_reviewed ?? false, data_consent: model?.data_consent ?? false, data_consent_date: model?.data_consent_at?.slice(0, 10) ?? "",
  });
  const [cats, setCats] = useState<string[]>(model?.categories ?? []);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const age = calcAge(v.birth_date);
  const minor = age !== null && age < 18;
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(v);
    const errs: Record<string, string> = {};
    if (!parsed.success) for (const i of parsed.error.issues) errs[String(i.path[0])] = i.message;
    if (cats.length === 0) errs["categories"] = "Escolha ao menos uma categoria";
    if (mode === "self" && !v.data_consent) errs["data_consent"] = "É necessário aceitar para continuar";
    if (v.data_consent && !v.data_consent_date) errs["data_consent_date"] = "Informe a data da autorização";
    if (mode === "staff" && minor && v.guardian_consent && !v.guardian_consent_date) errs["guardian_consent_date"] = "Informe a data da autorização do responsável";
    if (minor && mode === "self") {
      if (!v.guardian_name.trim()) errs["guardian_name"] = "Obrigatório para menores";
      if (!v.guardian_phone.trim()) errs["guardian_phone"] = "Obrigatório para menores";
      if (!v.guardian_consent) errs["guardian_consent"] = "O responsável precisa autorizar";
    }
    if (age !== null && (age < 0 || age > 100)) errs["birth_date"] = "Data inválida";
    setErrors(errs);
    if (!parsed.success || Object.keys(errs).length) {
      toast.error("Revise os campos destacados.");
      return;
    }
    setBusy(true);
    try {
      const consentDate = v.data_consent_date;
      const guardianDate = v.guardian_consent_date;
      const { guardian_consent_date: _guardianConsentDate, data_consent_date: _dataConsentDate, ...modelFields } = parsed.data;
      const payload = { ...modelFields, categories: cats, data_consent_at: v.data_consent && consentDate ? `${consentDate}T12:00:00.000Z` : null, guardian_consent_at: minor && v.guardian_consent && guardianDate ? `${guardianDate}T12:00:00.000Z` : null, ...(mode === "staff" ? { minor_reviewed: minor ? v.minor_reviewed : false } : {}), ...(minor ? {} : { guardian_name: null, guardian_phone: null, guardian_relation: null, guardian_consent: false, guardian_consent_at: null }) };
      let id = model?.id;
      if (id) {
        const { error } = await supabase.from("models").update(payload).eq("id", id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("models").insert({ ...payload, ...(mode === "self" && userId ? { user_id: userId } : {}) }).select("id").single();
        if (error) throw error;
        id = data.id;
      }
      if (avatar && id) {
        const path = `${id}/avatar/${safeFileName(avatar.name)}`;
        const up = await supabase.storage.from("model-media").upload(path, avatar, { contentType: avatar.type });
        if (up.error) throw up.error;
        const { error } = await supabase.from("models").update({ avatar_path: path }).eq("id", id);
        if (error) throw error;
      }
      await qc.invalidateQueries();
      toast.success(model ? "Perfil salvo." : "Cadastro enviado para aprovação.");
      onSaved(id!);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-10" noValidate>
      <section className="grid gap-6 md:grid-cols-[10rem_minmax(0,1fr)]">
        <div>
          {avatar ? (
            <img src={URL.createObjectURL(avatar)} alt="Pré-visualização" className="aspect-[3/4] w-40 object-cover" />
          ) : (
            <SignedImage path={model?.avatar_path} alt="Foto de perfil" className="aspect-[3/4] w-40" />
          )}
          <label className="mt-2 block cursor-pointer text-xs underline underline-offset-4">
            {model?.avatar_path || avatar ? "Trocar foto" : "Enviar foto de perfil"}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => setAvatar(e.target.files?.[0] ?? null)} />
          </label>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nome completo *" error={errors["full_name"]}><Input value={v.full_name} onChange={set("full_name")} /></Field>
          <Field label="Nome artístico" error={errors["artistic_name"]}><Input value={v.artistic_name} onChange={set("artistic_name")} /></Field>
          <Field label="Data de nascimento *" error={errors["birth_date"]} hint={age !== null ? `${age} anos` : undefined}>
            <Input type="date" value={v.birth_date} onChange={set("birth_date")} />
          </Field>
          <Field label="Gênero (opcional)" hint="Usado apenas quando o casting exigir.">
            <select className={selectClass} value={v.gender} onChange={set("gender")}>
              <option value="">Prefiro não informar</option><option value="feminino">Feminino</option><option value="masculino">Masculino</option><option value="nao_binario">Não binário</option>
            </select>
          </Field>
        </div>
      </section>

      {minor && (
        <section className="space-y-5 border border-warning/60 bg-warning/10 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.14em]"><AlertTriangle className="size-4" /> Menor de idade</p>
          <p className="text-sm text-muted-foreground">Coletamos apenas o necessário do responsável legal. Autorização e alvará devem ser enviados em Documentos e passam por revisão da agência.</p>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Responsável legal" error={errors["guardian_name"]}><Input value={v.guardian_name} onChange={set("guardian_name")} /></Field>
            <Field label="Parentesco"><Input value={v.guardian_relation} onChange={set("guardian_relation")} /></Field>
            <Field label="Telefone do responsável" error={errors["guardian_phone"]}><Input value={v.guardian_phone} onChange={set("guardian_phone")} /></Field>
          </div>
          {mode === "self" && <>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={v.guardian_consent} onChange={(e) => setV((p) => ({ ...p, guardian_consent: e.target.checked, guardian_consent_date: e.target.checked ? (p.guardian_consent_date || new Date().toISOString().slice(0, 10)) : "" }))} />
              <span>Declaro que sou o responsável legal e autorizo o cadastro e o tratamento dos dados deste menor pela May Company.</span>
            </label>
            {errors["guardian_consent"] && <p className="text-xs text-destructive">{errors["guardian_consent"]}</p>}
          </>}
        </section>
      )}

      <section>
        <p className="eyebrow mb-4">Medidas</p>
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          <Field label="Altura (cm)" error={errors["height_cm"]}><Input inputMode="numeric" value={v.height_cm} onChange={set("height_cm")} /></Field>
          <Field label="Busto/Tórax" error={errors["bust_cm"]}><Input inputMode="numeric" value={v.bust_cm} onChange={set("bust_cm")} /></Field>
          <Field label="Cintura" error={errors["waist_cm"]}><Input inputMode="numeric" value={v.waist_cm} onChange={set("waist_cm")} /></Field>
          <Field label="Quadril" error={errors["hips_cm"]}><Input inputMode="numeric" value={v.hips_cm} onChange={set("hips_cm")} /></Field>
          <Field label="Manequim"><Input value={v.dress_size} onChange={set("dress_size")} /></Field>
          <Field label="Calçado"><Input value={v.shoe_size} onChange={set("shoe_size")} /></Field>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Cidade"><Input value={v.city} onChange={set("city")} /></Field>
        <Field label="Estado">
          <select className={selectClass} value={v.state} onChange={set("state")}><option value="">—</option>{UF.map((u) => <option key={u}>{u}</option>)}</select>
        </Field>
        <Field label="Instagram" error={errors["instagram"]}><Input placeholder="@usuario" value={v.instagram} onChange={set("instagram")} /></Field>
        <Field label="WhatsApp" error={errors["whatsapp"]}><Input inputMode="tel" value={v.whatsapp} onChange={set("whatsapp")} /></Field>
      </section>

      <section>
        <p className="eyebrow mb-3">Categorias *</p>
        <div className="flex flex-wrap gap-2">
          {MODEL_CATEGORIES.map(([k, label]) => {
            const on = cats.includes(k);
            return (
              <button type="button" key={k} onClick={() => setCats((c) => (on ? c.filter((x) => x !== k) : [...c, k]))}
                className={cn("border px-3 py-1.5 text-xs transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-foreground")}>
                {label}
              </button>
            );
          })}
        </div>
        {errors["categories"] && <p className="mt-2 text-xs text-destructive">{errors["categories"]}</p>}
      </section>

      <section className="grid gap-5 sm:grid-cols-[14rem_minmax(0,1fr)]">
        <Field label="Disponibilidade">
          <select className={selectClass} value={v.availability} onChange={set("availability")}>
            <option value="disponivel">Disponível</option><option value="parcial">Disponibilidade parcial</option><option value="indisponivel">Indisponível</option>
          </select>
        </Field>
        <Field label="Sobre (opcional)"><Textarea rows={3} value={v.bio} onChange={set("bio")} /></Field>
      </section>

      {mode === "staff" && (
        <section className="space-y-4 border border-border p-5">
          <p className="eyebrow">Autorizações e consentimentos — uso interno</p>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={v.data_consent} onChange={(e) => setV((p) => ({ ...p, data_consent: e.target.checked, data_consent_date: e.target.checked ? p.data_consent_date : "" }))} />
            <span>Autorização de uso de dados e materiais recebida e conferida pela equipe.</span>
          </label>
          <Field label="Data da autorização LGPD" error={errors["data_consent_date"]}>
            <Input type="date" value={v.data_consent_date} onChange={set("data_consent_date")} disabled={!v.data_consent} />
          </Field>
          {minor && <>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={v.guardian_consent} onChange={(e) => setV((p) => ({ ...p, guardian_consent: e.target.checked, guardian_consent_date: e.target.checked ? p.guardian_consent_date : "" }))} />
              <span>Autorização do responsável legal recebida e conferida.</span>
            </label>
            <Field label="Data da autorização do responsável" error={errors["guardian_consent_date"]}>
              <Input type="date" value={v.guardian_consent_date} onChange={set("guardian_consent_date")} disabled={!v.guardian_consent} />
            </Field>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={v.minor_reviewed} onChange={(e) => setV((p) => ({ ...p, minor_reviewed: e.target.checked }))} />
              <span>Documentação do menor revisada pela equipe.</span>
            </label>
          </>}
          <p className="text-xs text-muted-foreground">Marque somente após conferir a autorização assinada. O registro não substitui o documento.</p>
        </section>
      )}

      {mode === "self" && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={v.data_consent} onChange={(e) => setV((p) => ({ ...p, data_consent: e.target.checked, data_consent_date: e.target.checked ? (p.data_consent_date || new Date().toISOString().slice(0, 10)) : "" }))} />
          <span>Autorizo a May Company a armazenar e usar meus dados e materiais para fins de casting e agenciamento, conforme a LGPD. Documentos pessoais ficam privados e só a equipe autorizada pode acessá-los.</span>
        </label>
      )}
      {errors["data_consent"] && <p className="text-xs text-destructive">{errors["data_consent"]}</p>}

      <div className="flex gap-3 border-t border-border pt-6">
        <Button type="submit" disabled={busy}>{busy ? "Salvando…" : model ? "Salvar alterações" : mode === "self" ? "Enviar cadastro" : "Cadastrar modelo"}</Button>
      </div>
    </form>
  );
}
