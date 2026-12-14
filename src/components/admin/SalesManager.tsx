"use client";

import { useRef, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { adminRequest, formatTime, useAdminData } from "./admin-request";
import { amount, saleable, type Item, type Sale } from "@/lib/catalog/types";
import s from "./Studio.module.css";

function totals(sales: Sale[]) {
  const sums = new Map<string,number>();
  for (const sale of sales) if (!sale.cancelled) sums.set(sale.currency,(sums.get(sale.currency) ?? 0) + sale.total);
  return Array.from(sums,([currency,sum])=>amount(sum,currency)).join(" · ") || "Sin ventas activas";
}
export function SalesManager({admin,buyers}:{admin:boolean; buyers:boolean}) {
  const sales = useAdminData<{sales:Sale[]}>("/api/admin/sales");
  const catalog = useAdminData<{items:Item[]}>("/api/admin/catalog");
  const [query,search] = useState("");
  const [selected,select] = useState("");
  const [units,setUnits] = useState(1);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [error,setError] = useState("");
  const pending = useRef("");
  const items = (catalog.result?.items ?? []).filter(i=>saleable(i.kind)&&i.status==="published"&&i.stock!==0&&i.price!==null);
  const item = items.find(i=>i.id===selected);
  const matches = (sale:Sale)=>[sale.title,sale.email,sale.buyer,sale.phone,sale.seller].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const records = sales.result?.sales ?? [];
  const visible = records.filter(matches);
  const groups = new Map<string,Sale[]>();
  if (buyers) for(const row of records){
    const key = row.email || row.phone.replace(/\D/g,"");
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key)!.push(row);
  }
  const contacts = Array.from(groups.entries()).filter(([,rows])=>rows.some(matches));
  function refresh() {sales.reload();catalog.reload();}
  async function save(body:object,form?:HTMLFormElement){
    if(busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const {sale} = await adminRequest<{sale:Sale}>("/api/admin/sales","POST",body);
      if(form) {form.reset(); select("");setUnits(1);pending.current="";}
      setNotice((sale.cancelled?"Venta anulada":"Venta registrada")+" · "+sale.title+" · "+amount(sale.total,sale.currency));
      refresh();
    } catch(cause){setError(cause instanceof Error?cause.message:"No se pudo guardar la venta.");catalog.reload();}
    finally {setBusy(false);}
  }
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!item) return;
    pending.current ||= crypto.randomUUID();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    void save({...values,id:pending.current,item:item.id,version:item.version,units},event.currentTarget);
  }
  function row(sale:Sale){
    return <li key={sale.id}>
      <div><span className={s.tag}>{sale.cancelled?"Anulada":"Registrada"}</span>
        <strong>{sale.buyer} · {sale.title}</strong>
        <small>{sale.email} {sale.phone}</small>
        <small>{formatTime(sale.created)} · {sale.seller}</small>
        {sale.notes && <small>{sale.notes}</small>}
      </div>
      <div className={s.actions}><strong>{sale.units} u. · {amount(sale.total,sale.currency)}</strong>
        {!buyers&&admin&&!sale.cancelled&&<button className={s.remove} disabled={busy} onClick={()=>{
          if(window.confirm("¿Anular esta venta y devolver las unidades al inventario? Los pagos externos se gestionan por separado.")) void save({action:"cancel",id:sale.id});
        }}>Anular</button>}
      </div>
    </li>;
  }
  const failure = error || sales.error || (!buyers && catalog.error);
  return <>
    <header className={s.pageHead}><p>Comercial</p><h1>{buyers?"Compradores":"Ventas"}</h1>
      <p className={s.lead}>{buyers?"Contactos e historial de compras, agrupados por correo o teléfono.":"Registrá una venta confirmada para actualizar las existencias. Las compras en plataformas externas se ingresan manualmente."} {!admin&&"Solo ves las ventas que registraste."}</p>
    </header>
    {failure && <p className={s.error} role="alert">{failure} <button onClick={()=>{setError("");refresh();}}>Actualizar</button></p>}
    <p role="status" className={s.success}>{notice}</p>
    {!buyers && <form className={s.panel} onSubmit={submit}>
      <h2>Nueva venta</h2>
      {catalog.result&&!items.length?<p className={s.hint}>Para vender se necesita una ficha publicada con precio y disponibilidad en Inventario.</p>:
      <><fieldset disabled={busy} className={s.fields}>
        <label>Producto o actividad<select required value={item?.id??""} onChange={e=>{select(e.target.value);setUnits(1);}}>
          <option value="">Elegí una ficha</option>{items.map(i=><option key={i.id} value={i.id}>{i.title} · {amount(i.price,i.currency)}</option>)}
        </select></label>
        <label>Unidades {item&&item.stock!==null&&" · "+item.stock+" disponibles"}<input required type="number" min="1" max={item?.stock??1000000} value={units||""} onChange={e=>setUnits(Number(e.target.value))}/></label>
        <label>Comprador<input required name="buyer" maxLength={130}/></label>
        <label>Correo electrónico<input type="email" name="email" maxLength={254}/></label>
        <label>Teléfono<input type="tel" name="phone" maxLength={35}/><small>Completá el correo o el teléfono.</small></label>
        <label>Nota interna<input name="notes" maxLength={1000}/></label>
      </fieldset>
      <div className={s.headRow}><strong>{item&&"Total · "+amount((item.price??0)*units,item.currency)}</strong>
        <button className={s.primary} disabled={busy||!item}>{busy?"Guardando…":"Registrar venta"}</button></div></>}
    </form>}
    <section className={s.panel}>
      <div className={s.headRow}><h2>{buyers?"Directorio":"Historial"}</h2><p className={s.tag}>{buyers?contacts.length+" contactos":totals(visible)}</p></div>
      <div className={s.tools}><label>Buscar por persona o producto<span className={s.search}><Search size={16}/><input type="search" value={query} onChange={e=>search(e.target.value)}/></span></label></div>
      {!sales.result&&!sales.error&&<p role="status">Cargando…</p>}
      {sales.result&&!visible.length&&<p className={s.hint}>No hay registros para esta vista.</p>}
      {buyers? contacts.map(([key,rows])=><details className={s.history} key={key}>
        <summary>{rows[0].buyer} · {key} · {totals(rows)}</summary>
        <ul className={s.plainList}>{rows.map(row)}</ul></details>):<ul className={s.plainList}>{visible.map(row)}</ul>}
    </section>
  </>;
}
