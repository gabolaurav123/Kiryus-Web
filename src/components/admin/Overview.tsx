"use client";

import Link from "next/link";
import type { TeamRole } from "@/lib/crm/types";
import { Newspaper, CalendarDays, ChartNoAxesCombined, ShoppingBag, Package, ArrowUpRight, FilePenLine, Link2, ContactRound, MessagesSquare, UsersRound, Eye, Repeat, MousePointerClick } from "lucide-react";
import type { CmsPage } from "@/lib/cms/types";
import { formatTime, useAdminData } from "./admin-request";
import s from "./Studio.module.css";

export function Overview({ role, leadsEnabled }: { role: TeamRole; leadsEnabled: boolean }) {
  const admin = role === "admin";
  return <>
    <header className={s.pageHead}><p>Comunidad Kiryus</p><h1>Resumen</h1></header>
    {admin && <QuickReport/>}
    <div className={s.cards}>
      {role !== "editor" && <Link href="/admin/crm" className={s.card}><ContactRound/><h2>CRM · Contactos</h2><p>Edita fichas y exporta la tabla para Excel.</p><ArrowUpRight size={20}/></Link>}
      {admin && <Link href="/admin/meta" className={s.card}><Link2/><h2>Conectar con Meta</h2><p>WhatsApp Business, Facebook e Instagram.</p><ArrowUpRight size={20}/></Link>}
      {role !== "sales" && <Link href="/admin/contenido" className={s.card}><FilePenLine/><h2>Editar la web</h2><p>Páginas, borradores y versiones.</p><ArrowUpRight size={20}/></Link>}
      {role !== "editor" && leadsEnabled && <Link href="/admin/consultas" className={s.card}><MessagesSquare/><h2>Leads y seguimiento</h2><p>Consultas y próximos pasos.</p><ArrowUpRight size={20}/></Link>}
      {role !== "sales" && <Link href="/admin/publicaciones" className={s.card}><Newspaper/><h2>Publicaciones</h2><p>Historias y secciones de inicio.</p><ArrowUpRight size={20}/></Link>}
      {role !== "sales" && <Link href="/admin/eventos" className={s.card}><CalendarDays/><h2>Eventos</h2><p>Fechas, lugares e inscripciones.</p><ArrowUpRight size={20}/></Link>}
      <Link href="/admin/inventario" className={s.card}><Package/><h2>Inventario</h2><p>E-books, cursos, talleres y planes.</p><ArrowUpRight size={20}/></Link>
      {role !== "editor" && <Link href="/admin/ventas" className={s.card}><ShoppingBag/><h2>Ventas</h2><p>Registrá una venta o consultá el historial.</p><ArrowUpRight size={20}/></Link>}
    </div>
    {role !== "sales" && <Activity/>}
  </>;
}
function QuickReport() {
  const {result,error,reload} = useAdminData<{visitors:number;views:number;sessions:number;returning:number}>("/api/admin/visitantes?resumen=1");
  const metrics = [
    {label:"Visitantes",Icon:UsersRound,value:result?.visitors},
    {label:"Sesiones",Icon:MousePointerClick,value:result?.sessions},
    {label:"Páginas vistas",Icon:Eye,value:result?.views},
    {label:"Recurrentes",Icon:Repeat,value:result?.returning},
  ];
  return <section className={s.quick} aria-label="Actividad del sitio">
    <div className={s.headRow}><h2><ChartNoAxesCombined size={19}/> Últimos 14 días</h2>
      <Link href="/admin/visitantes">Ver informe y directorio <ArrowUpRight size={16}/></Link>
    </div>
    {error ? <p role="alert" className={s.error}>{error} <button onClick={reload}>Reintentar</button></p> :
    <dl>{metrics.map(({label,Icon,value})=><div key={label}><dt><Icon size={17}/>{label}</dt><dd>{value?.toLocaleString("es-AR")??"…"}</dd></div>)}</dl>}
    {result?.views===0 && <p>Se cuentan las visitas de quienes aceptan compartir estadísticas.</p>}
  </section>;
}
function Activity() {
  const { result, error, reload } = useAdminData<{ pages: CmsPage[] }>("/api/admin/content");
  const pages = result?.pages ?? [];
  const recent = pages.flatMap(page => page.history.map(item => ({ ...item, page })))
    .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const actions = { save: "Borrador guardado", publish: "Contenido publicado", discard: "Borrador descartado", restore: "Versión recuperada" };
  return <>
    {error && <p className={s.error} role="alert">{error} <button type="button" onClick={reload}>Reintentar</button></p>}
    <section className={s.panel}><h2>Actividad editorial reciente</h2>
      {!result ? <p className={s.hint}>Cargando actividad…</p> : recent.length ? <ul className={s.plainList}>{recent.map(item =>
        <li key={item.page.id + "-" + item.version}><div><strong>{item.page.label}</strong><small>{actions[item.action]} · {item.by}</small></div><time dateTime={item.at}>{formatTime(item.at)}</time></li>
      )}</ul> : <p className={s.hint}>Aquí aparecerán los cambios que el equipo guarde o publique.</p>}
    </section>
  </>;
}
