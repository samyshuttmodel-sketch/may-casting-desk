import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { bookingsQuery, castingsQuery, type Booking, type Casting } from "@/lib/queries";
import { useSession } from "@/lib/use-session";
import { BOOKING_STATUS, CASTING_STATUS } from "@/lib/constants";
import { fmtDate } from "@/lib/model-utils";
import { EmptyState, PageHeader, Tag } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";

export const Route=createFileRoute("/_authenticated/calendario")({head:()=>({meta:[{ property: "og:title", content: "Calendário — MAY CASTING DESK" }, { property: "og:description", content: "Datas de castings e bookings da May Company." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "description", content: "Datas de castings e bookings da May Company." }, {title:"Calendário — MAY CASTING DESK"}]}),component:Calendar});
const dateKey=(d:Date)=>{const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,"0"),day=String(d.getDate()).padStart(2,"0");return y+"-"+m+"-"+day;};
type B=Booking&{models:{full_name:string;artistic_name:string|null}|null};
function Calendar(){
 const session=useSession(); const {data:bookings}=useSuspenseQuery(bookingsQuery()); const {data:castings}=useSuspenseQuery(castingsQuery());
 const [cursor,setCursor]=useState(()=>new Date()); const [mode,setMode]=useState<"mes"|"semana"|"dia">("mes");
 const year=cursor.getFullYear(),month=cursor.getMonth();
 const start=mode==="mes"?new Date(year,month,1):mode==="semana"?new Date(year,month,cursor.getDate()-((cursor.getDay()+6)%7)):new Date(year,month,cursor.getDate());
 const count=mode==="mes"?new Date(year,month+1,0).getDate():mode==="semana"?7:1;
 const days=Array.from({length:count},(_,i)=>new Date(start.getFullYear(),start.getMonth(),start.getDate()+i));
 const events=useMemo(()=>[
 ...(bookings as B[]).filter(b=>b.work_date).map(b=>({date:b.work_date ?? "",title:b.project,sub:session.isStaff?(b.models?.artistic_name||b.models?.full_name||"Modelo"):"Trabalho da May Company",status:b.status,href:"/bookings/"+b.id,type:"Booking",time:b.work_time||b.arrival_time})),
 ...(session.isStaff?(castings as Casting[]).filter(c=>c.event_date).map(c=>({date:c.event_date ?? "",title:c.title,sub:[c.client,c.city].filter(Boolean).join(" · "),status:c.status,href:"/castings/"+c.id,type:"Casting",time:c.event_time})):[])
 ],[bookings,castings,session.isStaff]);
 const move=(n:number)=>setCursor(new Date(year,month+(mode==="mes"?n:0),cursor.getDate()+(mode==="mes"?0:n*(mode==="semana"?7:1))));
 const title=mode==="mes"?cursor.toLocaleDateString("pt-BR",{month:"long",year:"numeric"}):mode==="semana"?"Semana de "+fmtDate(dateKey(start)):fmtDate(dateKey(cursor));
 return <><PageHeader eyebrow="Agenda operacional" title="Calendário" description="Visualize datas de trabalho, castings e compromissos registrados."><div className="flex gap-1">{(["dia","semana","mes"] as const).map(m=><Button key={m} size="sm" variant={mode===m?"default":"outline"} onClick={()=>setMode(m)}>{m==="mes"?"Mês":m.charAt(0).toUpperCase()+m.slice(1)}</Button>)}</div></PageHeader>
 <div className="mb-4 flex items-center justify-between"><Button variant="outline" size="sm" onClick={()=>move(-1)}>Anterior</Button><h2 className="font-display text-xl capitalize">{title}</h2><Button variant="outline" size="sm" onClick={()=>move(1)}>Próximo</Button></div>
 {events.length===0?<EmptyState title="Agenda vazia">Não há datas registradas para exibir.</EmptyState>:<div className={mode==="mes"?"grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3":"space-y-2"}>{days.map(day=>{const key=dateKey(day);const list=events.filter(e=>e.date===key);return <section key={key} className="min-h-28 border border-border p-3"><p className="eyebrow">{day.toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"short"})}</p>{list.length===0?<p className="mt-4 text-xs text-muted-foreground">Sem eventos</p>:<div className="mt-2 space-y-2">{list.map((e,i)=><Link key={i} to={e.href as never} className="block border-l-2 border-accent pl-2 py-1 hover:bg-muted/50"><div className="flex flex-wrap items-center gap-2"><Tag>{e.type}</Tag><span className="text-xs text-muted-foreground">{e.time||""}</span></div><p className="mt-1 text-sm font-medium">{e.title}</p><p className="text-xs text-muted-foreground">{e.sub}</p><p className="mt-1 text-xs">{e.type==="Booking"?BOOKING_STATUS[e.status]??e.status:CASTING_STATUS[e.status]??e.status}</p></Link>)}</div>}</section>})}</div>}</>;
}