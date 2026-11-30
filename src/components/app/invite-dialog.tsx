import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { castingsQuery } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { selectClass } from "./ui-bits";

export function InviteDialog({ modelIds, castingId, trigger }: { modelIds: string[]; castingId?: string; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [cid, setCid] = useState(castingId ?? "");
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const { data: castings } = useQuery({ ...castingsQuery(), enabled: open && !castingId });

  async function send() {
    if (!cid) { toast.error("Escolha um casting."); return; }
    setBusy(true);
    const rows = modelIds.map((model_id) => ({ casting_id: cid, model_id, source: "convite", status: "convite_recebido" as const }));
    const { error, data } = await supabase.from("casting_participants").upsert(rows, { onConflict: "casting_id,model_id", ignoreDuplicates: true }).select("id");
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    await supabase.from("castings").update({ status: "convites_enviados" }).eq("id", cid).in("status", ["rascunho", "aberto"]);
    toast.success(`${data?.length ?? 0} convite(s) enviados. Já convidados foram ignorados.`);
    qc.invalidateQueries();
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle className="font-display text-3xl font-medium">Convidar {modelIds.length} modelo(s)</DialogTitle></DialogHeader>
        {!castingId && (
          <select className={selectClass} value={cid} onChange={(e) => setCid(e.target.value)}>
            <option value="">Escolha o casting…</option>
            {(castings ?? []).filter((c) => !["finalizado", "cancelado"].includes(c.status)).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        )}
        <p className="text-sm text-muted-foreground">Cada modelo recebe uma notificação e pode aceitar, recusar, informar indisponibilidade ou pedir informações.</p>
        <Button onClick={send} disabled={busy || modelIds.length === 0}>{busy ? "Enviando…" : "Enviar convites"}</Button>
      </DialogContent>
    </Dialog>
  );
}
