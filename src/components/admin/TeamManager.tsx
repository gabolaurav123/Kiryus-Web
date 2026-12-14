"use client";

import { useRef, useState, type FormEvent } from "react";
import { UserPlus, UserRoundCog, Search } from "lucide-react";
import type { TeamUser } from "@/lib/crm/types";
import { adminRequest, useAdminData } from "./admin-request";
import s from "./Studio.module.css";

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export function TeamManager({ currentId }: { currentId: string }) {
  const { result, setResult, error, reload } = useAdminData<{ users: TeamUser[] }>("/api/admin/users");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<TeamUser | "new" | null>(null);
  const [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const editor = useRef<HTMLElement>(null);
  const existing = editing && editing !== "new" ? editing : null;
  const self = existing?.id === currentId;
  const users = result?.users ?? [];
  const visible = users.filter(user => normalize(user.name + " " + user.email).includes(normalize(query.trim())) && (filter === "all" || user.active === (filter === "active")));
  function open(user: TeamUser | "new") {
    setEditing(user); setFailure(""); setNotice("");
    requestAnimationFrame(() => { editor.current?.scrollIntoView({ block: "nearest" }); editor.current?.focus(); });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || saving.current || existing?.bootstrap) return;
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const role = self ? existing?.role : data.get("role");
    const active = self ? existing?.active : data.get("active") === "true";
    saving.current = true; setBusy(true); setFailure(""); setNotice("");
    try {
      const patch = existing ? {
        ...(name !== existing.name && { name }), ...(email !== existing.email && { email }),
        ...(role !== existing.role && { role }), ...(active !== existing.active && { active }),
        ...(password && { password }),
      } : { name, email, password, role };
      if (existing && Object.keys(patch).length === 0) { setEditing(null); return; }
      const { user } = await adminRequest<{ user: TeamUser }>(
        existing ? "/api/admin/users/" + encodeURIComponent(existing.id) : "/api/admin/users",
        existing ? "PATCH" : "POST", patch
      );
      setResult({ users: existing ? users.map(previous => previous.id === user.id ? user : previous) : [...users, user] });
      setNotice(existing ? "Cuenta actualizada." : "Cuenta creada."); setEditing(null);
      if (self && (password || email !== existing?.email)) window.location.replace("/admin/login");
    } catch (cause) {
      setFailure(cause instanceof Error ? cause.message : "No se pudo guardar la cuenta.");
    } finally { saving.current = false; setBusy(false); }
  }
  return <>
    <header className={s.pageHead}><p>Equipo de Kiryus</p><div className={s.headRow}><h1>Usuarios</h1><button className={s.primary} type="button" onClick={() => open("new")} disabled={!!editing || !result}><UserPlus size={17}/>Crear cuenta</button></div>
      <p className={s.lead}>Personas que tienen acceso a la administración del sitio.</p>
    </header>
    <p role="status" className={s.success}>{notice}</p>
    {editing && <section ref={editor} tabIndex={-1} className={s.panel} aria-labelledby="user-form-title">
      <h2 id="user-form-title">{existing ? "Editar cuenta" : "Crear cuenta"}</h2>
      <form key={existing?.id || "new"} onSubmit={save}>
        <fieldset className={s.fields} disabled={busy}>
          <label>Nombre<input name="name" autoComplete="off" maxLength={100} required defaultValue={existing?.name}/></label>
          <label>Correo electrónico<input name="email" type="email" autoComplete="off" maxLength={254} required defaultValue={existing?.email}/></label>
          <label>Rol<select name="role" defaultValue={existing?.role || "editor"} disabled={self}><option value="editor">Editor</option><option value="sales">Ventas y seguimiento</option><option value="admin">Administrador</option></select>
            <small>Edición gestiona la web. Ventas atiende consultas y registra operaciones. Administración controla todos los accesos.</small>
          </label>
          {existing && <label>Acceso<select name="active" disabled={self} defaultValue={String(existing.active)}><option value="true">Activo</option><option value="false">Desactivado</option></select><small>Desactivar la cuenta cierra sus sesiones.</small></label>}
          <label>{existing ? "Nueva contraseña (opcional)" : "Contraseña inicial"}<input type="password" name="password" minLength={14} maxLength={256} autoComplete="new-password" required={!existing}/>
            <small>Mínimo 14 caracteres.{existing ? " Al cambiarla, la persona deberá iniciar sesión otra vez." : ""}</small></label>
        </fieldset>
        {failure && <p className={s.error} role="alert">{failure}</p>}
        <div className={s.actions}><button type="submit" className={s.primary} disabled={busy}>{busy ? "Guardando…" : existing ? "Guardar cambios" : "Crear usuario"}</button><button type="button" className={s.secondary} disabled={busy} onClick={() => setEditing(null)}>Cancelar</button></div>
      </form>
    </section>}
    <section className={s.panel}><h2>Cuentas del equipo</h2>
      <div className={s.tools}><label><span>Buscar por nombre o correo</span><span className={s.search}><Search size={16} aria-hidden="true"/><input type="search" value={query} onChange={event => setQuery(event.target.value)} /></span></label>
        <label>Estado<select value={filter} onChange={event => setFilter(event.target.value)}><option value="all">Todos</option><option value="active">Activos</option><option value="inactive">Desactivados</option></select></label>
      </div>
      {error && <p role="alert" className={s.error}>{error} <button type="button" onClick={reload}>Reintentar</button></p>}
      {!result && !error && <p className={s.hint}>Cargando cuentas…</p>}
      {result && <p className={s.hint} role="status">{visible.length === 1 ? "1 cuenta" : visible.length + " cuentas"}</p>}
      <ul className={s.plainList}>{visible.map(user => <li key={user.id}>
        <div><strong>{user.name} {user.id === currentId && <span className={s.tag}>Tu cuenta</span>}</strong><small>{user.email}</small><small>{user.role === "admin" ? "Administrador" : user.role === "sales" ? "Ventas" : "Editor"} · {user.active ? "Activo" : "Desactivado"}</small></div>
        {user.bootstrap ? <span className={s.hint}>Cuenta principal</span> : <button className={s.secondary} disabled={!!editing} onClick={() => open(user)} aria-label={`Editar a ${user.name}`}><UserRoundCog size={16}/>Editar</button>}
      </li>)}</ul>
    </section>
  </>;
}
