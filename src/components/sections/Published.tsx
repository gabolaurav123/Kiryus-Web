import Link from "next/link";
import { ArrowUpRight, CalendarDays, Library, Microscope, NotebookText, Sprout, ShoppingBag, Map, BookOpen } from "lucide-react";
import { amount, kinds, type Item } from "@/lib/catalog/types";
import s from "./Published.module.css";

const icons = { articulo: NotebookText, ebook: BookOpen, plan: Map, producto: ShoppingBag, taller: Microscope, curso: Library, evento: CalendarDays, seccion: Sprout };
export function eventEnded(item: Item) {
  const today = new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Argentina/Buenos_Aires"}).format(new Date());
  return item.kind === "evento" && Boolean(item.date) && item.date < today;
}
export function Label({item}: {item:Item}) {
  const Icon = icons[item.kind];
  const date = item.date && new Intl.DateTimeFormat("es",{dateStyle:"long",timeZone:"UTC"}).format(new Date(item.date));
  return <div className={s.label}><Icon size={18} aria-hidden="true"/>{[kinds[item.kind],date,item.location].filter(Boolean).join(" · ")}</div>;
}
export function Published({items,title,more}:{items:Item[];title:string;more?:boolean}) {
  if (!items.length) return null;
  return <section className={"container "+s.collection} aria-label={title}>
    <div className={s.head}><h2>{title}</h2>{more&&<Link className="text-link" href="/blog">Ver el cuaderno <ArrowUpRight size={18}/></Link>}</div>
    <div className={s.grid}>{items.map(item=><Link key={item.id} className={s.card} href={"/recursos/"+item.id}>
      <Label item={item}/><h3>{item.title}</h3><p>{item.summary}</p>
      <div className={s.end}><span>{eventEnded(item)?"Evento finalizado":item.stock===0?"Agotado":item.price!==null?amount(item.price,item.currency):"Ver más"}</span><ArrowUpRight aria-hidden="true" size={20}/></div>
    </Link>)}</div>
  </section>;
}
