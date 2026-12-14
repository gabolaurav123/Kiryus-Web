import { cache } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Label, eventEnded } from "@/components/sections/Published";
import s from "@/components/sections/Published.module.css";
import { pageMetadata } from "@/lib/metadata";
import { publishedItems } from "@/lib/catalog/store";
import { amount, herbalId, saleable } from "@/lib/catalog/types";
import { siteConfig } from "@/lib/config";

export const dynamic = "force-dynamic";
type Props = {params:Promise<{id:string}>};
const readItem = cache(async (id:string)=>{
  const item = (await publishedItems()).find(row=>row.id===id && id!==herbalId);
  if(!item) notFound();
  return item;
});
export async function generateMetadata({params}:Props) {
  const item = await readItem((await params).id);
  return pageMetadata(item.title,item.summary,"/recursos/"+item.id);
}
export default async function Page({params}: Props) {
  const item = await readItem((await params).id);
  const event = item.kind==="evento";
  const sell = saleable(item.kind);
  const href = item.link || (sell ? "https://wa.me/"+siteConfig.whatsapp+"?text="+encodeURIComponent("Hola, Kiryus. Quiero saber más sobre "+item.title+".") : "");
  const closed = eventEnded(item) ? "Evento finalizado" : item.stock===0 ? "Agotado" : "";
  const action = !item.link ? "Consultar por WhatsApp" : !sell ? "Más información" : ["evento","curso","taller"].includes(item.kind) ? "Inscribirme" : "Comprar";
  return <article className={s.article}>
    <Link className="text-link" href={event?"/evento":item.kind==="seccion"?"/":"/blog"}><ArrowLeft size={18}/> {event?"Eventos":item.kind==="seccion"?"Inicio":"Cuaderno y recursos"}</Link>
    <Label item={item}/><h1>{item.title}</h1><p className={s.intro}>{item.summary}</p>
    {item.body && <div className={s.body}>{item.body}</div>}
    {(sell||href) && <div className={s.row}>
      {closed ? <strong>{closed}</strong> : <>
        {item.price!==null&&<strong>{amount(item.price,item.currency)}</strong>}
        <a href={href} target="_blank" rel="noopener noreferrer" className="button">{action} <ArrowUpRight size={18}/></a>
      </>}
    </div>}
  </article>;
}
