"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { LayoutDashboard, PanelsTopLeft, UsersRound, MessagesSquare, ExternalLink, LogOut, Sprout } from "lucide-react";
import type { CrmSession } from "@/lib/crm/types";
import { adminRequest } from "./admin-request";
import s from "./Studio.module.css";

export type Area = "inicio" | "contenido" | "usuarios" | "consultas";

export function AdminShell({ area, session, leadsEnabled, children }: {
  area: Area; session: CrmSession; leadsEnabled: boolean; children: ReactNode;
}) {
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);
  const nav = [
    { id: "inicio", label: "Resumen", href: "/admin", Icon: LayoutDashboard },
    { id: "contenido", label: "Contenido", href: "/admin/contenido", Icon: PanelsTopLeft },
    ...(session.role === "admin" ? [{ id: "usuarios", label: "Usuarios", href: "/admin/usuarios", Icon: UsersRound }] : []),
    ...(session.role === "admin" && leadsEnabled ? [{ id: "consultas", label: "Consultas", href: "/admin/consultas", Icon: MessagesSquare }] : []),
  ];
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
    <aside className={s.sidebar}>
      <Link href="/admin" className={s.brand}><span className={s.brandIcon}><Sprout aria-hidden="true" /></span><span>Kiryus<small>Administración</small></span></Link>
      <nav aria-label="Administración" className={s.nav}>{nav.map(({ id, label, href, Icon }) =>
        <Link key={id} href={href} aria-current={area === id ? "page" : undefined}><Icon size={18} aria-hidden="true" />{label}</Link>
      )}</nav>
      <div className={s.sideBottom}>
        <Link href="/" target="_blank" rel="noopener noreferrer">Abrir sitio web <ExternalLink size={15} aria-hidden="true" /></Link>
        <div className={s.account}><strong>{session.name}</strong><span>{session.email}</span><small>{session.role === "admin" ? "Administración" : "Edición"}</small></div>
        <button onClick={logout} disabled={leaving}><LogOut size={16} aria-hidden="true"/>{leaving ? "Cerrando…" : "Cerrar sesión"}</button>
        {error && <p role="alert">{error}</p>}
      </div>
    </aside>
    <div className={s.content}>{children}</div>
  </div>;
}
