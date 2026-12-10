"use client";

import Link from "next/link";
import { ArrowUpRight, FilePenLine, MessagesSquare, UsersRound } from "lucide-react";
import type { CmsPage } from "@/lib/cms/types";
import { formatTime, useAdminData } from "./admin-request";
import s from "./Studio.module.css";

export function Overview({ admin, leadsEnabled }: { admin: boolean; leadsEnabled: boolean }) {
  const { result, error, reload } = useAdminData<{ pages: CmsPage[] }>("/api/admin/content");
  const pages = result?.pages ?? [];
  const drafts = pages.filter(page => page.draft);
  const recent = pages.flatMap(page => page.history.map(item => ({ ...item, page })))
    .sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const actions = { save: "Borrador guardado", publish: "Contenido publicado", discard: "Borrador descartado", restore: "Versión recuperada" };
  return <>
    <header className={s.pageHead}><p>Administración del sitio</p><h1>Resumen</h1></header>
    <div className={s.cards}>
      <Link href="/admin/contenido" className={s.primaryCard}><FilePenLine aria-hidden="true"/><h2>Editar la web</h2><p>{result ? `${pages.length} páginas editables · ${drafts.length} con borrador` : "Accede al contenido y sus versiones."}</p><ArrowUpRight size={20} aria-hidden="true"/></Link>
      {admin && <Link href="/admin/usuarios" className={s.card}><UsersRound aria-hidden="true"/><h2>Usuarios del equipo</h2><p>Gestiona cuentas, permisos y accesos.</p><ArrowUpRight size={20} aria-hidden="true"/></Link>}
      {admin && leadsEnabled && <Link href="/admin/consultas" className={s.card}><MessagesSquare aria-hidden="true"/><h2>Consultas</h2><p>Revisa los contactos y su seguimiento.</p><ArrowUpRight size={20} aria-hidden="true"/></Link>}
    </div>
    {error && <p className={s.error} role="alert">{error} <button type="button" onClick={reload}>Reintentar</button></p>}
    <section className={s.panel}><h2>Actividad editorial reciente</h2>
      {!result ? <p className={s.hint}>Cargando actividad…</p> : recent.length ? <ul className={s.plainList}>{recent.map(item =>
        <li key={item.page.id + "-" + item.version}><div><strong>{item.page.label}</strong><small>{actions[item.action]} · {item.by}</small></div><time dateTime={item.at}>{formatTime(item.at)}</time></li>
      )}</ul> : <p className={s.hint}>Aquí aparecerán los cambios que el equipo guarde o publique.</p>}
    </section>
  </>;
}
