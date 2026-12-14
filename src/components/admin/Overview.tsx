"use client";

import Link from "next/link";
import type { TeamRole } from "@/lib/crm/types";
import { ChartNoAxesCombined, ShoppingBag, Package, ArrowUpRight, FilePenLine, MessagesSquare, UsersRound } from "lucide-react";
import type { CmsPage } from "@/lib/cms/types";
import { formatTime, useAdminData } from "./admin-request";
import s from "./Studio.module.css";

export function Overview({ role, leadsEnabled }: { role: TeamRole; leadsEnabled: boolean }) {
  const admin = role === "admin";
  return <>
    <header className={s.pageHead}><p>Comunidad Kiryus</p><h1>Resumen</h1></header>
    <div className={s.cards}>
      {admin && <Link href="/admin/visitantes" className={s.primaryCard}><ChartNoAxesCombined/><h2>Visitantes</h2><p>Actividad, fuentes de tráfico y recorridos.</p><ArrowUpRight size={20}/></Link>}
      {role !== "sales" && <Link href="/admin/contenido" className={s.card}><FilePenLine/><h2>Editar la web</h2><p>Páginas, borradores y versiones.</p><ArrowUpRight size={20}/></Link>}
      {role !== "editor" && leadsEnabled && <Link href="/admin/consultas" className={s.card}><MessagesSquare/><h2>Leads y seguimiento</h2><p>Consultas y próximos pasos.</p><ArrowUpRight size={20}/></Link>}
      <Link href="/admin/inventario" className={s.card}><Package/><h2>Inventario</h2><p>E-books, cursos, talleres y planes.</p><ArrowUpRight size={20}/></Link>
      {role !== "editor" && <Link href="/admin/ventas" className={s.card}><ShoppingBag/><h2>Ventas</h2><p>Registrá una venta o consultá el historial.</p><ArrowUpRight size={20}/></Link>}
      {admin && <Link href="/admin/usuarios" className={s.card}><UsersRound/><h2>Equipo y vendedores</h2><p>Cuentas, permisos y accesos.</p><ArrowUpRight size={20}/></Link>}
    </div>
    {role !== "sales" && <Activity/>}
  </>;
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
