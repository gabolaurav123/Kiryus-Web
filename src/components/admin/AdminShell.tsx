"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X, LayoutDashboard, PanelsTopLeft, UsersRound, MessagesSquare, ExternalLink, LogOut, Sprout, ChartNoAxesCombined, Newspaper, CalendarDays, Package, ShoppingBag, ContactRound, MessageCircle, Link2, Search } from "lucide-react";
import type { CrmSession } from "@/lib/crm/types";
import { adminRequest } from "./admin-request";
import s from "./Studio.module.css";

export type Area = "inicio" | "contenido" | "usuarios" | "consultas" | "publicaciones" | "inventario" | "ventas" | "compradores" | "visitantes" | "whatsapp" | "eventos" | "crm" | "meta";

export function AdminShell({ area, session, leadsEnabled, children }: {
  area: Area; session: CrmSession; leadsEnabled: boolean; children: ReactNode;
}) {
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const admin = session.role === "admin";
  const edit = session.role !== "sales";
  const sell = session.role !== "editor";
  const normalize = (value:string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  function closeMenu() {
    setOpen(false);
    setQuery("");
    toggle.current?.focus();
  }
  const nav = [
    { id: "inicio", label: "Resumen", Icon: LayoutDashboard, group: "Mi jornada", show: true },
    { id: "visitantes", label: "Visitantes", Icon: ChartNoAxesCombined, group: "Mi jornada", show: admin },
    { id: "contenido", label: "Editar páginas", Icon: PanelsTopLeft, group: "Sitio web", show: edit },
    { id: "publicaciones", label: "Publicaciones", Icon: Newspaper, group: "Sitio web", show: edit },
    { id: "eventos", label: "Eventos", Icon: CalendarDays, group: "Sitio web", show: edit },
    { id: "inventario", label: "Inventario", Icon: Package, group: "Comercial", show: true },
    { id: "ventas", label: "Ventas", Icon: ShoppingBag, group: "Comercial", show: sell },
    { id: "compradores", label: "Compradores", Icon: ContactRound, group: "Comercial", show: sell },
    { id: "crm", label: "CRM · Contactos", Icon: ContactRound, group: "Comunicación", show: sell },
    { id: "meta", label: "Conectar con Meta", Icon: Link2, group: "Comunicación", show: admin },
    { id: "consultas", label: "Leads y seguimiento", Icon: MessagesSquare, group: "Comunicación", show: sell && leadsEnabled },
    { id: "whatsapp", label: "WhatsApp", Icon: MessageCircle, group: "Comunicación", show: admin },
    { id: "usuarios", label: "Equipo y vendedores", Icon: UsersRound, group: "Administración", show: admin },
  ].filter(item => item.show && normalize([item.label,item.group,item.id].join(" ")).includes(normalize(query.trim())));
  async function logout() {
    setLeaving(true); setError("");
    try {
      await adminRequest("/api/admin/logout", "POST", {});
      window.location.replace("/admin/login");
    } catch {
      setLeaving(false); setError("No se pudo cerrar tu sesión. Inténtalo de nuevo.");
    }
  }
  return <div className={s.studio}>
    <aside className={s.sidebar} onKeyDown={e=>{if(e.key==="Escape" && open) closeMenu();}}>
      <div className={s.headRow}>
      <Link href="/admin" className={s.brand}><span className={s.brandIcon}><Sprout aria-hidden="true" /></span><span>Kiryus<small>Administración</small></span></Link>
      <button ref={toggle} type="button" className={s.menuButton} aria-controls="panel-navigation" aria-expanded={open} onClick={()=>open?closeMenu():setOpen(true)}>
        {open?<X size={18} aria-hidden/>:<Menu size={18} aria-hidden/>}{open?"Cerrar":"Menú"}
      </button>
      </div>
      <div id="panel-navigation" className={s.navPanel} data-open={open}>
      <div className={s.navSearch}><Search size={16}/><input aria-label="Buscar en el panel" placeholder="Buscar en el panel" type="search" value={query} onChange={e=>setQuery(e.target.value)}/></div>
      <nav aria-label="Administración" className={s.nav}>{nav.map(({ id, label, group, Icon }, i) =>
        <div key={id}>
          {group !== nav[i-1]?.group && <p className={s.group}>{group}</p>}
          <Link href={id === "inicio" ? "/admin" : "/admin/"+id} onClick={()=>{if(open) closeMenu();}} aria-current={area === id ? "page" : undefined}><Icon size={18} aria-hidden="true" />{label}</Link>
        </div>
      )}{!nav.length && <p>Sin resultados</p>}</nav>
      <div className={s.sideBottom}>
        <Link href="/" target="_blank" rel="noopener noreferrer">Abrir sitio web <ExternalLink size={15} aria-hidden="true" /></Link>
        <div className={s.account}><strong>{session.name}</strong><span>{session.email}</span><small>{admin ? "Administración" : sell ? "Ventas" : "Edición"}</small></div>
        <button onClick={logout} disabled={leaving}><LogOut size={16} aria-hidden="true"/>{leaving ? "Cerrando…" : "Cerrar sesión"}</button>
        {error && <p role="alert">{error}</p>}
      </div>
      </div>
    </aside>
    <div className={s.content}>{children}</div>
  </div>;
}
