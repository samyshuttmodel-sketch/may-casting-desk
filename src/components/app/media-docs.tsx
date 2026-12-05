import { useState } from "react";
import { useQueryClient, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2, FileLock2, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { docsQuery, mediaQuery, safeFileName, signedUrl, signedUrlQuery } from "@/lib/queries";
import { DOC_KINDS, MEDIA_KINDS, POLAROID_SLOTS, getPolaroidSlot } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Tag, selectClass, statusTone } from "./ui-bits";

function MediaThumb({ path, isVideo }: { path: string; isVideo: boolean }) {
  const { data, isError, refetch, isFetching } = useQuery({
    ...signedUrlQuery("model-media", path),
    retry: (failureCount, error) =>
      failureCount < (error instanceof TypeError ? 4 : 2),
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
  });
  const [mediaLoadFailed, setMediaLoadFailed] = useState(false);
  const [refreshingUrl, setRefreshingUrl] = useState(false);

  async function retryMedia() {
    setMediaLoadFailed(false);
    setRefreshingUrl(true);
    try {
      await refetch({ cancelRefetch: true });
    } finally {
      setRefreshingUrl(false);
    }
  }

  if (isError || mediaLoadFailed) {
    return (
      <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 bg-muted p-2 text-center">
        <span className="text-xs text-muted-foreground">
          {isError ? "Não foi possível acessar este arquivo." : "O arquivo não abriu. O link pode ter expirado."}
        </span>
        <button
          type="button"
          className="text-xs underline"
          disabled={isFetching || refreshingUrl}
          onClick={() => void retryMedia()}
        >
          {isFetching || refreshingUrl ? "Tentando novamente…" : "Atualizar arquivo"}
        </button>
      </div>
    );
  }
  if (!data) return <div className="aspect-[3/4] w-full animate-pulse bg-muted" />;
  return isVideo ? (
    <video
      src={data}
      controls
      preload="none"
      onError={() => setMediaLoadFailed(true)}
      className="aspect-[3/4] w-full bg-muted object-cover"
    />
  ) : (
    <img
      src={data}
      alt=""
      loading="lazy"
      onError={() => setMediaLoadFailed(true)}
      className="aspect-[3/4] w-full object-cover"
    />
  );
}

export function MediaManager({ modelId, editable = true }: { modelId: string; editable?: boolean }) {
  const { data: media } = useSuspenseQuery(mediaQuery(modelId));
  const { data: docs } = useSuspenseQuery(docsQuery(modelId));
  const qc = useQueryClient();
  const [kind, setKind] = useState("polaroid");
  const [busy, setBusy] = useState(false);

  function uploadErrorMessage(error: unknown, stage: "storage" | "database", category: string) {
    if (error instanceof TypeError && /fetch/i.test(error.message)) {
      return stage === "storage"
        ? `A conexão com o Supabase caiu durante o envio de ${category}. O arquivo não foi confirmado. Verifique a conexão do site com o armazenamento e tente novamente.`
        : `O arquivo chegou ao armazenamento, mas a conexão caiu ao registrar ${category} no cadastro. Atualize a página antes de reenviar para evitar duplicidade.`;
    }
    const detail = error instanceof Error ? error.message : "Erro desconhecido";
    return stage === "storage"
      ? `Falha no armazenamento (${category}): ${detail}`
      : `Falha ao registrar o arquivo (${category}): ${detail}`;
  }

  async function uploadPolaroid(file: File | undefined, slotKey: string) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Envie uma imagem para esta polaroid."); return; }
    if (media.some((item) => item.kind === "polaroid" && item.path.includes(`/polaroid/${slotKey}-`))) {
      toast.error("Esta posição já tem uma foto. Remova a foto atual antes de enviar outra.");
      return;
    }
    setBusy(true);
    let stage: "storage" | "database" = "storage";
    let uploadedPath: string | null = null;
    try {
      const path = `${modelId}/polaroid/${slotKey}-${safeFileName(file.name)}`;
      const up = await supabase.storage.from("model-media").upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) throw up.error;
      uploadedPath = path;
      stage = "database";
      const { error } = await supabase.from("model_media").insert({ model_id: modelId, kind: "polaroid", path });
      if (error) throw error;
      uploadedPath = null;
      toast.success("Polaroid enviada.");
      await qc.invalidateQueries({ queryKey: ["media", modelId] });
    } catch (e) {
      if (uploadedPath) {
        const cleanup = await supabase.storage.from("model-media").remove([uploadedPath]);
        if (cleanup.error) {
          toast.error("O arquivo foi enviado ao armazenamento, mas não foi registrado. Avise a agência antes de tentar novamente.");
        } else {
          toast.error(uploadErrorMessage(e, stage, "polaroid"));
        }
      } else {
        toast.error(uploadErrorMessage(e, stage, "polaroid"));
      }
    } finally { setBusy(false); }
  }

  async function upload(files: FileList | null, targetKind: string) {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const f of Array.from(files)) {
        const isVideo = targetKind.startsWith("video");
        const isComposite = targetKind === "composite";
        const extension = f.name.split(".").pop()?.toLowerCase() ?? "";
        const compositeTypes: Record<string, string> = {
          jpg: "image/jpeg",
          jpeg: "image/jpeg",
          png: "image/png",
          webp: "image/webp",
          pdf: "application/pdf",
        };
        const compositeContentType = compositeTypes[extension];
        if (isVideo && !f.type.startsWith("video/")) throw new Error("Esta categoria aceita somente arquivos de vídeo.");
        if (isComposite && !compositeContentType) {
          throw new Error("Composite: envie JPG, JPEG, PNG, WEBP ou PDF.");
        }
        if (!isComposite && !isVideo && !f.type.startsWith("image/") && f.type !== "application/pdf") {
          throw new Error("Formato não aceito. Envie uma imagem ou PDF.");
        }
        if (f.size > 50 * 1024 * 1024) throw new Error("O arquivo ultrapassa o limite de 50 MB.");
        // Use a unique object path: two uploads with the same original filename
        // must never collide in Storage or overwrite a previous model asset.
        const uniqueName = `${Date.now()}-${crypto.randomUUID()}-${safeFileName(f.name)}`;
        const path = `${modelId}/${targetKind}/${uniqueName}`;
        let stage: "storage" | "database" = "storage";
        let uploaded = false;
        try {
          let up: Awaited<ReturnType<ReturnType<typeof supabase.storage.from>["upload"]>>;
          // Retry only transient browser fetch failures. Storage API errors (4xx/5xx)
          // are returned by Supabase and should be shown immediately.
          for (let attempt = 0; ; attempt++) {
            try {
              up = await supabase.storage.from("model-media").upload(path, f, {
                contentType: isComposite ? compositeContentType : (f.type || "application/octet-stream"),
                upsert: false,
              });
              break;
            } catch (networkError) {
              if (!(networkError instanceof TypeError) || !/fetch/i.test(networkError.message) || attempt >= 2) {
                throw networkError;
              }
              await new Promise((resolve) => window.setTimeout(resolve, 700 * (attempt + 1)));
            }
          }
          if (up.error) throw up.error;
          uploaded = true;
          stage = "database";
          const { error } = await supabase.from("model_media").insert({ model_id: modelId, kind: targetKind, path });
          if (error) throw error;
        } catch (e) {
          if (uploaded) {
            const cleanup = await supabase.storage.from("model-media").remove([path]);
            if (cleanup.error) {
              throw new Error(`O arquivo foi enviado, mas não foi registrado em ${targetKind}. Não reenvie ainda; solicite conferência à agência.`);
            }
          }
          throw new Error(uploadErrorMessage(e, stage, targetKind));
        }
      }
      toast.success("Material enviado.");
      await qc.invalidateQueries({ queryKey: ["media", modelId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha no envio.");
    } finally { setBusy(false); }
  }

  async function remove(id: string, path: string) {
    if (!confirm("Remover este material?")) return;
    const storage = await supabase.storage.from("model-media").remove([path]);
    if (storage.error) { toast.error(storage.error.message); return; }
    const { error } = await supabase.from("model_media").delete().eq("id", id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["media", modelId] });
  }

  const polaroids = media.filter((item) => item.kind === "polaroid");
  const legacyPolaroids = polaroids.filter((item) => !getPolaroidSlot(item.path));
  const requiredMedia = [
    ...POLAROID_SLOTS.map((slot) => ({
      key: "polaroid-" + slot.key,
      label: slot.label,
      received: polaroids.some((item) => getPolaroidSlot(item.path)?.key === slot.key),
    })),
    ...Object.entries(MEDIA_KINDS).filter(([key]) => key !== "polaroid").map(([key, label]) => ({
      key,
      label,
      received: media.some((item) => item.kind === key),
    })),
  ];
  const receivedCount = requiredMedia.filter((item) => item.received).length;
  const pendingCount = requiredMedia.length - receivedCount;

  return (
    <div className="space-y-6">
      <section className="space-y-3 border border-border p-4" aria-label="Materiais pendentes">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Materiais pendentes</p>
            <p className="text-sm text-muted-foreground">Acompanhamento dos materiais necessários para completar o perfil.</p>
          </div>
          <Tag tone={pendingCount === 0 ? "ok" : "warn"}>{pendingCount === 0 ? "Materiais completos" : pendingCount + " pendente(s)"}</Tag>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums">{receivedCount}/{requiredMedia.length}</span>
          <span className="text-xs text-muted-foreground">itens recebidos</span>
        </div>
        <div className="h-2 overflow-hidden bg-muted" role="progressbar" aria-valuenow={receivedCount} aria-valuemin={0} aria-valuemax={requiredMedia.length} aria-label="Progresso dos materiais">
          <div className="h-full bg-primary transition-all" style={{ width: (receivedCount / requiredMedia.length) * 100 + "%" }} />
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {requiredMedia.map((item) => (
            <li key={item.key} className="flex items-center justify-between gap-3 text-sm">
              <span>{item.label}</span>
              <Tag tone={item.received ? "ok" : "warn"}>{item.received ? "Enviado" : "Pendente"}</Tag>
            </li>
          ))}
        </ul>
        <div className="border-t border-border pt-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">Documentos enviados</p>
          {docs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum documento cadastrado. Os tipos disponíveis aparecem na seção de documentos.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {docs.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>{DOC_KINDS[doc.kind] ?? doc.kind}</span>
                  <Tag tone={statusTone(doc.status)}>{doc.status === "aprovado" ? "Aprovado" : doc.status === "reprovado" ? "Reprovado" : "Enviado"}</Tag>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      {kind === "polaroid" ? (
        <section className="space-y-4">
          <div>
            <p className="eyebrow">4 polaroids obrigatórias</p>
            <p className="text-sm text-muted-foreground">Envie uma imagem para cada posição. O perfil só poderá ser aprovado quando as quatro estiverem preenchidas. Limite: quatro polaroids.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {POLAROID_SLOTS.map((slot) => {
              const item = polaroids.find((entry) => getPolaroidSlot(entry.path)?.key === slot.key);
              return (
                <div key={slot.key} className="space-y-2 border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">{slot.label}</p>
                    <Tag tone={item ? "ok" : "warn"}>{item ? "Enviada" : "Obrigatória"}</Tag>
                  </div>
                  <p className="text-xs text-muted-foreground">{slot.instruction}</p>
                  {item ? (
                    <div className="relative">
                      <MediaThumb path={item.path} isVideo={false} />
                      {editable && <button onClick={() => remove(item.id, item.path)} aria-label={`Remover polaroid: ${slot.label}`} className="absolute top-1 right-1 bg-background/90 p-2"><Trash2 className="size-4" /></button>}
                    </div>
                  ) : (
                    <label className="relative flex min-h-12 cursor-pointer items-center justify-center border border-dashed border-border px-3 text-sm hover:border-primary">
                      <span className="pointer-events-none">{busy ? "Enviando…" : "Toque para escolher a foto"}</span>
                      <input type="file" accept="image/*" aria-label={`Enviar foto: ${slot.label}`} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" disabled={busy} onChange={(e) => uploadPolaroid(e.target.files?.[0], slot.key)} />
                    </label>
                  )}
                </div>
              );
            })}
          </div>
          {legacyPolaroids.length > 0 && (
            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Polaroids antigas sem identificação de enquadramento foram preservadas. Elas não substituem as quatro posições obrigatórias.</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {legacyPolaroids.map((item) => <div key={item.id} className="relative"><MediaThumb path={item.path} isVideo={false} />{editable && <button onClick={() => remove(item.id, item.path)} aria-label="Remover polaroid antiga" className="absolute top-1 right-1 bg-background/90 p-1"><Trash2 className="size-3.5" /></button>}</div>)}
              </div>
            </div>
          )}
        </section>
      ) : null}
      {Object.entries(MEDIA_KINDS).filter(([key]) => key !== "polaroid").map(([key, label]) => {
        const items = media.filter((item) => item.kind === key);
        return (
          <div key={key}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <p className="eyebrow">{label} · {items.length}</p>
              {editable && (
                <label className="relative inline-flex min-h-10 cursor-pointer items-center justify-center border border-primary px-4 text-sm hover:bg-primary hover:text-primary-foreground">
                  <span className="pointer-events-none">{busy && kind === key ? "Enviando…" : "Enviar " + label.toLowerCase()}</span>
                  <input type="file" multiple aria-label={"Enviar " + label} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" disabled={busy} accept={key.startsWith("video") ? "video/*" : key === "composite" ? "image/*,application/pdf" : "image/*"} onChange={(e) => { setKind(key); upload(e.target.files, key); e.currentTarget.value = ""; }} />
                </label>
              )}
            </div>
            {items.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum arquivo enviado ainda.</p> : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                {items.map((item) => (
                  <div key={item.id} className="group relative">
                    {item.path.toLowerCase().endsWith(".pdf") ? (
                      <div className="flex aspect-[3/4] items-center justify-center bg-muted text-xs">PDF</div>
                    ) : (
                      <MediaThumb
                        path={item.path}
                        isVideo={/\.(mp4|webm|mov|m4v|ogg)$/i.test(item.path)}
                      />
                    )}
                    {key.startsWith("video") && <Play className="pointer-events-none absolute top-2 left-2 size-4 text-primary-foreground" />}
                    {editable && <button onClick={() => remove(item.id, item.path)} aria-label="Remover" className="absolute top-1 right-1 bg-background/90 p-1"><Trash2 className="size-3.5" /></button>}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function DocumentManager({ modelId, staff }: { modelId: string; staff: boolean }) {
  const { data: docs } = useSuspenseQuery(docsQuery(modelId));
  const qc = useQueryClient();
  const [kind, setKind] = useState("rg");
  const [busy, setBusy] = useState(false);

  async function upload(f: File | undefined) {
    if (!f) return;
    setBusy(true);
    try {
      const path = `${modelId}/${kind}/${safeFileName(f.name)}`;
      const up = await supabase.storage.from("model-documents").upload(path, f, { contentType: f.type });
      if (up.error) throw up.error;
      const { error } = await supabase.from("model_documents").insert({ model_id: modelId, kind, path });
      if (error) throw error;
      toast.success("Documento enviado com segurança.");
      qc.invalidateQueries({ queryKey: ["docs", modelId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha no envio.");
    } finally {
      setBusy(false);
    }
  }
  async function open(path: string) {
    try {
      const url = await signedUrl("model-documents", path, 60);
      window.open(url, "_blank", "noopener");
    } catch {
      toast.error("Sem permissão para abrir este documento.");
    }
  }
  async function review(id: string, status: "aprovado" | "reprovado") {
    const { error } = await supabase.from("model_documents").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["docs", modelId] });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <select className={selectClass + " max-w-xs"} value={kind} onChange={(e) => setKind(e.target.value)}>
          {Object.entries(DOC_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <label className="inline-flex h-9 cursor-pointer items-center border border-primary px-4 text-sm hover:bg-primary hover:text-primary-foreground">
          {busy ? "Enviando…" : "Enviar documento"}
          <input type="file" className="sr-only" accept="image/*,application/pdf" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
        </label>
      </div>
      {!staff && <p className="text-xs text-muted-foreground">Por segurança, depois de enviados os documentos só podem ser abertos pela equipe da agência.</p>}
      {docs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum documento enviado.</p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {docs.map((d) => (
            <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:flex">
              <span className="flex min-w-0 items-center gap-2 text-sm sm:flex-1"><FileLock2 className="size-4 shrink-0" /> <span className="truncate">{DOC_KINDS[d.kind] ?? d.kind}</span></span>
              <Tag tone={statusTone(d.status)}>{d.status}</Tag>
              {staff && (
                <div className="col-span-2 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => open(d.path)}>Abrir (60s)</Button>
                  <Button size="sm" variant="ghost" onClick={() => review(d.id, "aprovado")}>Aprovar</Button>
                  <Button size="sm" variant="ghost" onClick={() => review(d.id, "reprovado")}>Reprovar</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
