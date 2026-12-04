import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bell, CheckCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { notificationsQuery, type Notification } from "@/lib/queries";
import { useSession } from "@/lib/use-session";
import { fmtDate } from "@/lib/model-utils";
import { EmptyState, PageHeader, Tag } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/notificacoes")({ head: () => ({ meta: [{ property: "og:title", content: "Notificações — MAY CASTING DESK" }, { property: "og:description", content: "Avisos e atualizações da sua conta na May Company." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "description", content: "Avisos e atualizações da sua conta na May Company." }, { title: "Notificações — MAY CASTING DESK" }] }), component: Notifications });
function Notifications() {
 const session=useSession(); const {data}=useSuspenseQuery(notificationsQuery(session.userId)); const qc=useQueryClient();
 const rows=data as Notification[]; const safeLink=(value:string|null)=>value&&value.startsWith("/")&&!value.startsWith("//")&&!value.includes("\\")&&!/[\\u0000-\\u001f]/.test(value)?value:null; const unread=rows.filter(n=>!n.read_at).length;
 async function mark(id:string){const {error}=await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("id",id).eq("user_id",session.userId);if(error){ toast.error(error.message); return; }await qc.invalidateQueries({queryKey:["notifications",session.userId]});}
 async function all(){const {error}=await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("user_id",session.userId).is("read_at",null);if(error){ toast.error(error.message); return; }await qc.invalidateQueries({queryKey:["notifications",session.userId]});toast.success("Notificações marcadas como lidas.");}
 return <><PageHeader eyebrow="Central de avisos" title="Notificações" description="Convites, atualizações de castings, bookings e pendências da sua conta.">{unread>0&&<Button variant="outline" onClick={all}><CheckCheck className="mr-2 size-4"/>Marcar todas como lidas</Button>}</PageHeader>
 <div className="mb-5 flex items-center gap-2 text-sm text-muted-foreground"><Bell className="size-4"/>{unread} não lida(s) · {rows.length} recentes</div>
 {rows.length===0?<EmptyState title="Tudo em dia">Quando houver uma atualização, ela aparecerá aqui.</EmptyState>:<div className="divide-y divide-border border-y border-border">{rows.map(n=><div key={n.id} className={`flex gap-3 py-4 ${n.read_at?"opacity-65":""}`}><div className="mt-1 size-2 shrink-0 rounded-full bg-accent" style={{visibility:n.read_at?"hidden":"visible"}}/><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-medium">{n.title}</p>{!n.read_at&&<Tag tone="accent">Nova</Tag>}</div>{n.body&&<p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{n.body}</p>}<p className="mt-2 text-xs text-muted-foreground">{fmtDate(n.created_at)}</p>{safeLink(n.link)&&<Link className="mt-2 inline-block text-sm underline underline-offset-4" to={safeLink(n.link)! as never}>Abrir detalhes</Link>}</div>{!n.read_at&&<Button size="sm" variant="ghost" onClick={()=>mark(n.id)}>Lida</Button>}</div>)}</div>}</>;
}