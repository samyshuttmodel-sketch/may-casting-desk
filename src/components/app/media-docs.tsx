import { useState } from "react";
import { useQueryClient, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Trash2, FileLock2, Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { docsQuery, mediaQuery, safeFileName, signedUrl, signedUrlQuery } from "@/lib/queries";
import { DOC_KINDS, MEDIA_KINDS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Tag, selectClass, statusTone } from "./ui-bits";

function MediaThumb({ path, isVideo }: { path: string; isVideo: boolean }) {
  const { data } = useQuery(signedUrlQuery("model-media", path));
  if (!data) return <div className="aspect-[3/4] w-full animate-pulse bg-muted" />;
  return isVideo ? (
    <video src={data} controls preload="none" className="aspect-[3/4] w-full bg-muted object-cover" />
  ) : (
    <img src={data} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />
  );
}

export function MediaManager({ modelId, editable = true }: { modelId: string; editable?: boolean }) {
  const { data: media } = useSuspenseQuery(mediaQuery(modelId));
  const qc = useQueryClient();
  const [kind, setKind] = useState("polaroid");
  const [busy, setBusy] = useState(false);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const f of Array.from(files)) {
        const isVideo = kind.startsWith("video");
        if (isVideo && !f.type.startsWith("video/")) throw new Error("Envie um arquivo de vídeo.");
        if (!isVideo && !f.type.startsWith("image/") && f.type !== "application/pdf") throw new Error("Envie imagens (ou PDF para composite).");
        const path = `${modelId}/${kind}/${safeFileName(f.name)}`;
        const up = await supabase.storage.from("model-media").upload(path, f, { contentType: f.type });
        if (up.error) throw up.error;
        const { error } = await supabase.from("model_media").insert({ model_id: modelId, kind, path });
        if (error) {
          const cleanup = await supabase.storage.from("model-media").remove([path]);
          if (cleanup.error) {
            throw new Error(`Falha ao registrar o arquivo (${error.message}) e ao limpar o upload temporário (${cleanup.error.message}).`);
          }
          throw error;
        }
      }
      toast.success("Material enviado.");
      qc.invalidateQueries({ queryKey: ["media", modelId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha no envio.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string, path: string) {
    if (!confirm("Remover este material?")) return;
    const { error: storageError } = await supabase.storage.from("model-media").remove([path]);
    if (storageError) {
      toast.error(`Não foi possível remover o arquivo: ${storageError.message}`);
      return;
    }
    const { error } = await supabase.from("model_media").delete().eq("id", id);
    if (error) {
      toast.error(`Arquivo removido, mas não foi possível atualizar o cadastro: ${error.message}`);
      qc.invalidateQueries({ queryKey: ["media", modelId] });
    } else {
      qc.invalidateQueries({ queryKey: ["media", modelId] });
    }
  }

  return (
    <div className="space-y-6">
      {editable && (
        <div className="flex flex-wrap items-end gap-3">
          <select className={selectClass + " max-w-xs"} value={kind} onChange={(e) => setKind(e.target.value)}>
            {Object.entries(MEDIA_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <label className="inline-flex h-9 cursor-pointer items-center border border-primary px-4 text-sm hover:bg-primary hover:text-primary-foreground">
            {busy ? "Enviando…" : "Enviar arquivos"}
            <input type="file" multiple className="sr-only" disabled={busy} accept={kind.startsWith("video") ? "video/*" : "image/*,application/pdf"} onChange={(e) => upload(e.target.files)} />
          </label>
        </div>
      )}
      {Object.entries(MEDIA_KINDS).map(([k, label]) => {
        const items = media.filter((m) => m.kind === k);
        return (
          <div key={k}>
            <p className="eyebrow mb-2">{label} · {items.length}</p>
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum arquivo.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                {items.map((m) => (
                  <div key={m.id} className="group relative">
                    {m.path.endsWith(".pdf") ? <div className="flex aspect-[3/4] items-center justify-center bg-muted text-xs">PDF</div> : <MediaThumb path={m.path} isVideo={k.startsWith("video")} />}
                    {k.startsWith("video") && <Play className="pointer-events-none absolute top-2 left-2 size-4 text-primary-foreground" />}
                    {editable && (
                      <button onClick={() => remove(m.id, m.path)} aria-label="Remover" className="absolute top-1 right-1 bg-background/90 p-1"><Trash2 className="size-3.5" /></button>
                    )}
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
      if (error) {
        const cleanup = await supabase.storage.from("model-documents").remove([path]);
        if (cleanup.error) {
          throw new Error(`Falha ao registrar o documento (${error.message}) e ao limpar o upload temporário (${cleanup.error.message}).`);
        }
        throw error;
      }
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
