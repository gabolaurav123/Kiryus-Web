"use client";

import { useState, type FormEvent } from "react";
import { Plus, Search } from "lucide-react";
import { adminRequest, useAdminData } from "./admin-request";
import { kinds, states, amount, currencies, saleable, herbalId, type Kind, type Item } from "@/lib/catalog/types";
import s from "./Studio.module.css";

const modes = {
  publicaciones: { title: "Publicaciones", kinds: ["articulo","seccion"], create: "Crear publicación", intro: "Publicá una historia en el cuaderno o agregá una sección a la portada." },
  eventos: { title: "Eventos", kinds: ["evento"], create: "Crear evento", intro: "Organizá los próximos encuentros, su fecha, el cupo y la inscripción." },
  inventario: { title: "Inventario", kinds: ["ebook","plan","curso","taller","producto","evento"], create: "Añadir al inventario", intro: "Precios, disponibilidad y fichas para la web y el equipo de ventas." },
};
type Mode = keyof typeof modes;
function blank(kind: Kind): Item {
  return { id:"",kind,title:"",summary:"",body:"",date:"",location:"",link:"",price:null,stock:null,currency:"COP",status:"draft",version:0,author:"",updated:"" };
}
export function Inventory({ mode, readOnly }: { mode: Mode; readOnly: boolean }) {
  const {result, error, setResult, reload} = useAdminData<{items:Item[]}>("/api/admin/catalog");
  const [editing,setEditing] = useState<Item|null>(null);
  const [query,setQuery] = useState("");
  const [filter,setFilter] = useState("current");
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [failure,setFailure] = useState("");
  const section = modes[mode];
  const visible = (result?.items ?? []).filter(item =>
    section.kinds.includes(item.kind) && (filter === "current" ? item.status !== "deleted" : item.status === filter)
    && (item.title+" "+kinds[item.kind]).toLocaleLowerCase("es").includes(query.trim().toLocaleLowerCase("es"))
  );
  function open(item: Item|null) { setEditing(item); setNotice(""); setFailure(""); }
  async function save(item: Item) {
    if(busy) return;
    if(item.status === "deleted" && !window.confirm("¿Mover «"+item.title+"» a la papelera? Podrás recuperarlo como borrador.")) return;
    setBusy(true); setFailure(""); setNotice("");
    try {
      const data = await adminRequest<{item: Item}>("/api/admin/catalog","POST",item);
      setResult({items:[data.item,...(result?.items??[]).filter(old=>old.id!==data.item.id)]});
      setEditing(null); setQuery(""); setFilter(item.status === "deleted" ? "deleted" : "current");
      setNotice(data.item.title+" · "+states[data.item.status]);
    } catch(cause) { setFailure(cause instanceof Error ? cause.message : "No se pudo guardar."); }
    finally { setBusy(false); }
  }
  return <>
    <header className={s.pageHead}><p>{mode==="inventario" ? "Comercial" : "Sitio web"}</p><div className={s.headRow}>
      <h1>{section.title}</h1>
      {!readOnly && !editing && <button className={s.primary} disabled={!result} onClick={()=>open(blank(section.kinds[0] as Kind))}><Plus size={18}/>{section.create}</button>}
    </div><p className={s.lead}>{section.intro}</p></header>
    {error && <p role="alert" className={s.error}>{error} <button onClick={reload}>Reintentar</button></p>}
    {notice && <p role="status" className={s.success}>{notice}</p>}
    {failure && <p role="alert" className={s.error}>{failure} <button onClick={reload}>Actualizar la lista</button></p>}
    {editing ? <ItemForm item={editing} options={section.kinds} onSave={save} busy={busy} close={()=>open(null)}/> :
      <section className={s.panel}>
        <div className={s.tools}><label>Buscar<span className={s.search}><Search size={16}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></span></label>
          {!readOnly && <label>Visibilidad<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="current">Todas excepto papelera</option>{Object.entries(states).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
        </div>
        {!result && !error && <p role="status">Cargando…</p>}
        {result && !visible.length && <p className={s.hint}>No hay resultados para esta vista.</p>}
        <ul className={s.plainList}>{visible.map(item=><li key={item.id}>
          <div><span className={s.tag}>{states[item.status]}</span><strong>{item.title}</strong>
            <small>{kinds[item.kind]} {item.date && " · "+item.date} {item.location && " · "+item.location}</small>
            {saleable(item.kind) && <small>{amount(item.price,item.currency)} · {item.stock===null?"Sin límite":item.stock+" disponibles"}</small>}
          </div>
          <div className={s.actions}>
            {item.status==="published" && <a href={item.id===herbalId?"/#botiquin-herbal":"/recursos/"+item.id} target="_blank" rel="noopener noreferrer" className={s.textLink}>Ver en la web</a>}
            {!readOnly && (item.status==="deleted" ? <button className={s.secondary} disabled={busy} onClick={()=>save({...item,status:"draft"})}>Recuperar borrador</button> : <>
              <button className={s.secondary} disabled={busy} onClick={()=>open(item)}>Editar</button>
              <button className={s.secondary} disabled={busy} onClick={()=>save({...item,status:item.status==="published"?"hidden":"published"})}>{item.status==="published"?"Ocultar":"Publicar"}</button>
              <button className={s.remove} disabled={busy} onClick={()=>save({...item,status:"deleted"})}>Eliminar</button>
            </>)}
          </div>
        </li>)}</ul>
      </section>}
  </>;
}
function ItemForm({item,options,busy,close,onSave}:{item:Item;options:string[];busy:boolean;close:()=>void;onSave:(value:Item)=>void}) {
  const [kind,setKind] = useState(item.kind);
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name:string)=>String(form.get(name)??"");
    const num = (name:string)=>text(name)===""?null:Number(text(name));
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;
    const status = (submitter?.value || item.status) as Item["status"];
    onSave({...item,kind,status,title:text("title"),summary:text("summary"),body:text("body"),link:text("link"),date:text("date"),location:text("location"),currency:text("currency") || "COP",stock:num("stock"),price:num("price")});
  }
  return <form className={s.panel} onSubmit={submit}>
    <div className={s.headRow}><h2>{item.id?"Editar ficha":"Nueva ficha"}</h2><button type="button" className={s.secondary} onClick={close} disabled={busy}>Cancelar</button></div>
    <fieldset className={s.editorFields} disabled={busy}>
      <label>Tipo<select value={kind} onChange={e=>setKind(e.target.value as Kind)} disabled={item.id===herbalId}>{options.map(key=><option key={key} value={key}>{kinds[key as Kind]}</option>)}</select></label>
      <label>Título<input required name="title" maxLength={150} defaultValue={item.title}/></label>
      <label>Resumen para la web (obligatorio al publicar)<textarea name="summary" rows={3} maxLength={480} defaultValue={item.summary}/></label>
      <label>Contenido<textarea name="body" rows={8} maxLength={30000} defaultValue={item.body}/></label>
      {(kind==="evento" || kind==="curso" || kind==="taller") && <div className={s.fields}>
        <label>Fecha de inicio{kind==="evento"?" (obligatoria al publicar)":""}<input type="date" name="date" defaultValue={item.date}/></label><label>Lugar o modalidad<input name="location" maxLength={200} defaultValue={item.location}/></label>
      </div>}
      {saleable(kind) && <div className={s.fields}>
        <label>Precio por unidad<input type="number" min="0" max="10000000000" step="0.01" name="price" defaultValue={item.price??""} placeholder="Consultar"/></label>
        <label>Moneda<select name="currency" defaultValue={item.currency}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
        <label>Unidades o plazas disponibles<input type="number" min="0" max="1000000" name="stock" defaultValue={item.stock??""} placeholder="Sin límite"/></label>
      </div>}
      <label>Enlace opcional de {saleable(kind)?"compra o inscripción":"referencia"}<input type="url" name="link" placeholder="https://" maxLength={1200} defaultValue={item.link}/></label>
    </fieldset>
    {item.status==="published" && <p className={s.hint}>Guardar como borrador retira esta ficha de la web hasta que vuelvas a publicarla.</p>}
    <div className={s.actions}><button className={s.primary} disabled={busy} value="published">{busy?"Guardando…":"Guardar y publicar"}</button>
      <button className={s.secondary} value="draft" disabled={busy}>Guardar como borrador</button>
      {item.id && <button className={s.secondary} value="hidden" disabled={busy}>Guardar y ocultar</button>}
    </div>
  </form>;
}
