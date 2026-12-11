import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { bookingsQuery, castingsQuery, modelsQuery, type Booking, type Casting, type Model } from "@/lib/queries";
import { useSession } from "@/lib/use-session";
import { BOOKING_STATUS, CASTING_STATUS, MODEL_STATUS, categoryLabel } from "@/lib/constants";
import { brl } from "@/lib/model-utils";
import { EmptyState, PageHeader, Restricted, Tag } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route=createFileRoute("/_authenticated/relatorios")({head:()=>({meta:[{ property: "og:title", content: "Relatórios — MAY CASTING DESK" }, { property: "og:description", content: "Indicadores e relatórios operacionais da May Company." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "description", content: "Indicadores e relatórios operacionais da May Company." }, {title:"Relatórios — MAY CASTING DESK"}]}),component:Reports});
function csvCell(v:unknown){let s=String(v??"");if(/^[=+@\\-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
function download(rows:(string | number | null)[][],name:string){const csv="\uFEFF"+rows.map(r=>r.map(csvCell).join(";")).join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));const a=document.createElement("a");a.href=url;a.download=name;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);}
function Reports(){
 const session=useSession();if(session.role !== "admin")return <Restricted/>;return <ReportData/>;
}
function ReportData(){
 const {data:bookings}=useSuspenseQuery(bookingsQuery());const {data:models}=useSuspenseQuery(modelsQuery());const {data:castings}=useSuspenseQuery(castingsQuery());
 const [from,setFrom]=useState("");const [to,setTo]=useState("");
 const filtered=(bookings as Booking[]).filter(b=>(!from||(!!b.work_date&&b.work_date>=from))&&(!to||(!!b.work_date&&b.work_date<=to)));
 const gross=filtered.reduce((s,b)=>s+Number(b.fee||0),0),agency=filtered.reduce((s,b)=>s+Number(b.agency_amount||0),0),net=filtered.reduce((s,b)=>s+Number(b.model_net||0),0);
 const pending=filtered.filter(b=>["aguardando_confirmacao","aguardando_pagamento"].includes(b.status));
 const statuses=Object.entries(BOOKING_STATUS).map(([key,label])=>({key,label,count:filtered.filter(b=>b.status===key).length}));
 const categoryCounts=useMemo(()=>{const map=new Map<string,number>();(models as Model[]).forEach(m=>(m.categories||[]).forEach(c=>map.set(c,(map.get(c)||0)+1)));return [...map.entries()].sort((a,b)=>b[1]-a[1]);},[models]);
 const exportBookings=()=>{download([["Projeto","Cliente","Marca","Modelo ID","Data","Status","Cachê bruto","Comissão %","Agência","Líquido modelo","Pagamento previsto"],...filtered.map(b=>[b.project,b.client,b.brand,b.model_id,b.work_date,BOOKING_STATUS[b.status]||b.status,b.fee,b.commission_pct,b.agency_amount,b.model_net,b.payment_due])],"may-bookings.csv");toast.success("Relatório exportado.");};
 const exportModels=()=>{download([["Nome","Cidade","Estado","Status","Categorias"],...(models as Model[]).map(m=>[m.artistic_name||m.full_name,m.city,m.state,MODEL_STATUS[m.status]||m.status,(m.categories||[]).map(categoryLabel).join(", ")])],"may-modelos.csv");toast.success("Relatório exportado.");};
 const exportCastings=()=>{download([["Casting","Cliente","Marca","Data","Status","Tipo"],...(castings as Casting[]).map(c=>[c.title,c.client,c.brand,c.event_date,CASTING_STATUS[c.status]||c.status,c.job_type])],"may-castings.csv");toast.success("Relatório exportado.");};
 return <><PageHeader eyebrow="Gestão · Indicadores" title="Relatórios" description="Indicadores calculados a partir dos registros existentes e exportação em CSV."/>
 <div className="mb-6 grid gap-3 sm:grid-cols-2"><label className="text-xs text-muted-foreground">De<Input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="text-xs text-muted-foreground">Até<Input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label></div>
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Modelos cadastrados",value:(models as Model[]).length},{label:"Modelos aprovados",value:(models as Model[]).filter(m=>m.status==="aprovado").length},{label:"Castings cadastrados",value:(castings as Casting[]).length},{label:"Bookings no período",value:filtered.length}].map(x=><div key={x.label} className="border border-border p-4"><p className="eyebrow">{x.label}</p><p className="mt-2 font-display text-3xl">{x.value}</p></div>)}</div>
 <section className="mt-8"><h2 className="mb-3 font-display text-2xl">Resumo financeiro</h2><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Cachê bruto",value:brl(gross)},{label:"Comissão da agência",value:brl(agency)},{label:"Líquido dos modelos",value:brl(net)},{label:"Pendências",value:pending.length}].map(x=><div key={x.label} className="border border-border p-4"><p className="eyebrow">{x.label}</p><p className="mt-2 font-display text-2xl">{x.value}</p></div>)}</div></section>
 <section className="mt-8 grid gap-8 lg:grid-cols-2"><div><h2 className="mb-3 font-display text-2xl">Bookings por status</h2><div className="space-y-3">{statuses.map(s=><div key={s.key} className="flex items-center justify-between border-b border-border pb-2 text-sm"><span>{s.label}</span><Tag>{s.count}</Tag></div>)}</div></div><div><h2 className="mb-3 font-display text-2xl">Modelos por categoria</h2>{categoryCounts.length===0?<EmptyState title="Sem categorias cadastradas"/>:<div className="space-y-3">{categoryCounts.map(([k,n])=><div key={k} className="flex items-center justify-between border-b border-border pb-2 text-sm"><span>{categoryLabel(k)}</span><Tag>{n}</Tag></div>)}</div>}</div></section>
 <section className="mt-8 border-t border-border pt-6"><h2 className="mb-3 font-display text-2xl">Exportar dados</h2><p className="mb-4 text-sm text-muted-foreground">Arquivos CSV separados por assunto. O filtro de período se aplica ao relatório de bookings.</p><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={exportBookings}><Download className="mr-2 size-4"/>Bookings</Button><Button variant="outline" onClick={exportModels}><Download className="mr-2 size-4"/>Modelos</Button><Button variant="outline" onClick={exportCastings}><Download className="mr-2 size-4"/>Castings</Button></div></section>
 </>;
}