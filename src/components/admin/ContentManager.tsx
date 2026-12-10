"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, ChevronDown, History, Search } from "lucide-react";
import type { CmsPage } from "@/lib/cms/types";
import { adminRequest, formatTime, useAdminData } from "./admin-request";
import s from "./Studio.module.css";

const actionLabels = { save: "Borrador guardado", publish: "Publicado", restore: "Versión recuperada", discard: "Borrador descartado" };
export function ContentManager() {
  const { result, setResult, error, reload } = useAdminData<{ pages: CmsPage[] }>("/api/admin/content");
  const selected = useSearchParams().get("pagina");
  const [query, setQuery] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const [notice, setNotice] = useState("");
  const pages = result?.pages ?? [];
  const page = pages.find(item => item.id === selected) || pages[0];
  const matches = pages.filter(item => item.label.toLocaleLowerCase("es").includes(query.trim().toLocaleLowerCase("es")) || item.path.includes(query.trim()));
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", beforeUnload);
    const guardLink = (event: MouseEvent) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.target === "_blank" || anchor.href === window.location.href) return;
      if (!window.confirm("Hay cambios sin guardar. ¿Salir del editor y descartarlos?")) {
        event.preventDefault(); event.stopPropagation();
      }
    };
    document.addEventListener("click", guardLink, true);
    return () => { window.removeEventListener("beforeunload", beforeUnload); document.removeEventListener("click", guardLink, true); };
  }, [dirty]);
  function canLeave() { return !dirty || window.confirm("Hay cambios sin guardar. ¿Descartarlos y continuar?"); }
  function switchPage(id: string) {
    if (id === page?.id || !canLeave()) return;
    const url = new URL(window.location.href);
    url.searchParams.set("pagina", id);
    window.history.replaceState(null, "", url);
    setDirty(false); setNotice("");
  }
  function update(updated: CmsPage, message: string) {
    setResult({ pages: pages.map(item => item.id === updated.id ? updated : item) });
    setNotice(message); setDirty(false);
  }
  return <>
    <header className={s.pageHead}><p>Edición del sitio</p><h1>Contenido</h1><p className={s.lead}>Elige una página para editar sus textos y revisar los cambios antes de publicarlos.</p></header>
    {error && <p role="alert" className={s.error}>{error} <button type="button" onClick={reload}>Reintentar</button></p>}
    {!result && !error && <p role="status">Cargando páginas…</p>}
    {result && <div className={s.editorGrid}>
      <aside className={s.index} aria-label="Índice de páginas">
        <label>Buscar página<span className={s.search}><Search size={16} aria-hidden="true"/><input type="search" value={query} onChange={event => setQuery(event.target.value)} /></span></label>
        <ul>{matches.map(item => <li key={item.id}><button type="button" aria-current={page?.id === item.id ? "true" : undefined} disabled={busy} onClick={() => switchPage(item.id)}>
          <strong>{item.label}</strong><small>{item.draft ? "Borrador guardado" : item.path}</small>
        </button></li>)}</ul>
        {!matches.length && <p className={s.hint}>Ninguna página coincide.</p>}
      </aside>
      <div className={s.editorBody}>
        {notice && <p className={s.success} role="status">{notice}</p>}
        {page && <PageEditor key={page.id + ":" + page.version + ":" + refreshCount} page={page} onDirty={setDirty} setBusy={setBusy} busy={busy} onUpdate={update} onReload={async () => {
          if (!canLeave()) return;
          const fresh = await adminRequest<{ pages: CmsPage[] }>("/api/admin/content");
          setResult(fresh); setDirty(false); setNotice(""); setRefreshCount(value => value + 1);
        }} />}
      </div>
    </div>}
  </>;
}

type Action = "save" | "publish" | "discard" | "restore";
function PageEditor({ page, busy, setBusy, onDirty, onUpdate, onReload }: {
  page: CmsPage; busy: boolean; setBusy: (value: boolean) => void; onDirty: (value: boolean) => void;
  onUpdate: (page: CmsPage, message: string) => void; onReload: () => Promise<void>;
}) {
  const baseline = page.draft ?? page.published;
  const [values, setValues] = useState({ ...baseline });
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const working = useRef(false);
  const dirty = page.fields.some(field => values[field.key] !== baseline[field.key]);
  function change(key: string, value: string) {
    const next = { ...values, [key]: value };
    setValues(next); onDirty(page.fields.some(field => next[field.key] !== baseline[field.key]));
  }
  async function mutate(action: Action, revision?: number) {
    if (working.current) return;
    if (action === "publish" && !window.confirm("¿Publicar el borrador guardado de «" + page.label + "» en la web?")) return;
    if (action === "discard" && !window.confirm("¿Descartar el borrador guardado y volver al contenido publicado?")) return;
    if (action === "restore" && (dirty || page.draft) && !window.confirm("¿Reemplazar el borrador por esta versión?")) return;
    working.current = true; setBusy(true); setError("");
    try {
      const body = { action, expectedVersion: page.version, ...(action === "save" && { values }), ...(action === "restore" && { revision }) };
      const result = await adminRequest<{ page: CmsPage }>("/api/admin/content/" + encodeURIComponent(page.id), "PATCH", body);
      onUpdate(result.page, { save: "Borrador guardado.", publish: "Cambios publicados en la web.", discard: "Borrador descartado.", restore: "Versión recuperada como borrador." }[action]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "No pudimos guardar los cambios."); }
    finally { working.current = false; setBusy(false); }
  }
  function save(event: FormEvent) { event.preventDefault(); void mutate("save"); }
  return <section className={s.panel}>
    <header className={s.editorHead}><div><p className={s.hint}>{page.path}</p><h2>{page.label}</h2></div><a href={page.path} target="_blank" rel="noopener noreferrer" className={s.textLink}>Página pública <ArrowUpRight size={15} aria-hidden="true"/></a></header>
    <p role="status" className={s.state}>{dirty ? "Cambios sin guardar" : page.draft ? "Borrador guardado" : "Versión publicada"}</p>
    <div className={s.switch} aria-label="Vista del contenido"><button aria-pressed={!preview} type="button" onClick={() => setPreview(false)}>Editar texto</button><button aria-pressed={preview} type="button" onClick={() => setPreview(true)}>Revisar cambios</button></div>
    {preview ? <div className={s.review}><h3>Comparación con la web</h3>{page.fields.filter(field => values[field.key] !== page.published[field.key]).map(field =>
      <section key={field.key}><h4>{field.label}</h4><div className={s.comparison}><div><small>Publicado</small><p>{page.published[field.key]}</p></div><div><small>Propuesto</small><p>{values[field.key]}</p></div></div></section>
    )}{!page.fields.some(field => values[field.key] !== page.published[field.key]) && <p className={s.hint}>Los textos coinciden con la versión pública.</p>}</div> :
      <form onSubmit={save}>
        <fieldset className={s.editorFields} disabled={busy}>{page.fields.map(field => <label key={field.key}>{field.label}
          {field.multiline ? <textarea required rows={4} maxLength={field.maxLength} value={values[field.key] ?? ""} onChange={event => change(field.key, event.target.value)}/> :
            <input type="text" required maxLength={field.maxLength} value={values[field.key] ?? ""} onChange={event => change(field.key, event.target.value)} />}
        </label>)}</fieldset>
        <button className={s.primary} type="submit" disabled={busy || !dirty}>{busy ? "Guardando…" : "Guardar borrador"}</button>
      </form>}
    {page.draft && <div className={s.publish}>
      <a href={page.path + "?vista=borrador"} className={s.textLink} target="_blank" rel="noopener noreferrer">Vista previa del borrador guardado <ArrowUpRight size={15} aria-hidden="true"/></a>
      <p>La publicación usa el último borrador guardado.</p>
      <div className={s.actions}>
        <button className={s.primary} type="button" disabled={busy || dirty} onClick={() => void mutate("publish")}>Publicar cambios</button>
        <button className={s.secondary} type="button" disabled={busy || dirty} onClick={() => void mutate("discard")}>Descartar borrador</button>
      </div>
    </div>}
    {error && <div className={s.error} role="alert"><p>{error}</p><button type="button" disabled={busy} onClick={() => void onReload().catch(() => setError("No pudimos actualizar el contenido. Revisa la conexión."))}>Cargar versión actual</button></div>}
    <details className={s.history}><summary><History size={16} aria-hidden="true"/>Historial de versiones<ChevronDown size={15} aria-hidden="true"/></summary>
      <ul className={s.plainList}>{page.history.map(item => <li key={item.version}><div><strong>{actionLabels[item.action]}</strong><small>{item.by} · {formatTime(item.at)}</small></div>
        {item.action === "publish" && <button className={s.secondary} disabled={busy} onClick={() => void mutate("restore", item.version)}>Recuperar v{item.version}</button>}
      </li>)}</ul>
      <button className={s.secondary} type="button" disabled={busy || page.version === 0} onClick={() => void mutate("restore", 0)}>Recuperar texto original</button>
    </details>
  </section>;
}
