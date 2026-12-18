"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { QrCode, RefreshCw, Send, Unplug } from "lucide-react";
import { adminRequest, formatTime } from "./admin-request";
import s from "./Studio.module.css";
import w from "./WhatsAppPanel.module.css";

const labels = {
  disconnected: "Sin vincular", initializing: "Iniciando conexión", generating_qr: "Generando QR",
  qr_available: "QR disponible", connecting: "Conectando", connected: "Conectado",
  reconnecting: "Reconectando", error: "Conexión interrumpida",
};
type Status = {
  state: keyof typeof labels;
  qr: string | null;
  phoneNumber: string | null;
  accountName: string | null;
  error: string | null;
};
type Chat = { jid: string; name: string; text: string; at: string };
type Message = { id: string; at: string; outgoing: boolean; text: string; state: string };
type Inbox = { chats: Chat[]; messages: Message[] };
const api = "/api/admin/whatsapp";
const describe = (error: unknown) => error instanceof Error ? error.message : "No se pudo actualizar WhatsApp.";

export function WhatsAppPanel() {
  const [status, setStatus] = useState<Status>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const connected = status?.state === "connected";
  const interval = status?.state === "disconnected" || connected || status?.state === "error" ? 12000 : 2500;
  useEffect(() => {
    if (busy) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function update() {
      let delay = interval;
      try {
        const result = await adminRequest<Status>(api, "GET", undefined, controller.signal);
        if (!controller.signal.aborted) { setStatus(result); setError(""); }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setStatus(undefined); setError(describe(cause)); delay = 15000;
        }
      }
      if (!controller.signal.aborted) timer = setTimeout(update, delay);
    }
    void update();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [busy, interval, reload]);

  async function change(action: "connect" | "disconnect" | "reconnect") {
    if (busy) return;
    if (action === "disconnect" && !window.confirm("¿Desvincular WhatsApp de Kiryus? Para volver a conectar tendrás que escanear otro código.")) return;
    setBusy(true);
    setError("");
    try { setStatus(await adminRequest<Status>(api, "POST", { action })); }
    catch (cause) { setError(describe(cause)); }
    finally { setBusy(false); }
  }

  return <>
    <header className={s.pageHead}><p>Comunicación</p><h1>WhatsApp</h1><div className={s.actions}><a href="/admin/crm">Abrir CRM</a><a href="/admin/meta">Conectar con Meta</a></div></header>
    <section className={s.panel}>
      <div className={s.headRow}>
        <div>
          <h2>{status?.accountName || "WhatsApp de Kiryus"}</h2>
          <p className={s.state} role="status">{status ? labels[status.state] : error ? "Sin conexión" : "Consultando estado…"}
            {status?.phoneNumber && " · +" + status.phoneNumber}</p>
        </div>
        <div className={s.actions}>
          {status && !connected && ["disconnected", "error", "qr_available"].includes(status.state) &&
            <button type="button" className={s.primary} disabled={busy} onClick={() => void change(status.qr ? "reconnect" : "connect")}>
              <QrCode size={17}/>{status.qr ? "Renovar QR" : "Vincular WhatsApp"}
            </button>}
          {status && (connected || status.qr || status.phoneNumber) &&
            <button type="button" className={s.secondary} disabled={busy} onClick={() => void change("disconnect")}>
              <Unplug size={17}/>{status.qr ? "Cancelar" : "Desvincular"}
            </button>}
          <button type="button" className={s.secondary} disabled={busy} onClick={() => setReload(value => value + 1)}>
            <RefreshCw size={16}/>Actualizar
          </button>
        </div>
      </div>
      {(error || status?.error) && <p className={s.error} role="alert">{error || status?.error}</p>}
      {status && !connected && <div className={w.pair}>
        {status.qr && <Image src={status.qr} alt="Código de vinculación de WhatsApp de Kiryus" width={300} height={300} unoptimized />}
        <div>
          <p>Abrí WhatsApp en el teléfono de la comunidad. En <strong>Dispositivos vinculados</strong>, elegí <strong>Vincular un dispositivo</strong> y escaneá el código.</p>
          <p className={s.hint}>El código se actualiza mientras esperás. Mantenelo en privado.</p>
        </div>
      </div>}
    </section>
    {connected && <InboxPanel key={status.phoneNumber} />}
  </>;
}

function InboxPanel() {
  const [selected, setSelected] = useState("");
  const [inbox, setInbox] = useState<Inbox>();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [failure, setFailure] = useState("");
  const [sending, setSending] = useState(false);
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");
  const lock = useRef(false);
  const end = useRef<HTMLDivElement>(null);
  const current = inbox?.chats.find(chat => chat.jid === selected);
  const chats = inbox?.chats.filter(chat => (chat.name + " " + chat.jid).toLocaleLowerCase().includes(search.toLocaleLowerCase().trim()));
  const last = inbox?.messages.at(-1)?.id;
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function update() {
      try {
        const result = await adminRequest<Inbox>(api + "?view=chats&jid=" + encodeURIComponent(selected), "GET", undefined, controller.signal);
        if (!controller.signal.aborted) { setInbox(result); setError(""); }
      } catch (cause) {
        if (!controller.signal.aborted) setError(describe(cause));
      }
      if (!controller.signal.aborted) timer = setTimeout(update, 6000);
    }
    void update();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [selected, reload]);
  useEffect(() => {
    if (end.current) end.current.scrollTop = end.current.scrollHeight;
  }, [last]);

  function select(jid: string) {
    if (jid === selected || sending || !inbox) return;
    if (draft && !window.confirm("¿Descartar la respuesta sin enviar?")) return;
    setSelected(jid);
    setDraft("");
    setFailure("");
    setInbox({ ...inbox, messages: [] });
  }

  async function reply(event: FormEvent) {
    event.preventDefault();
    if (!current || !draft.trim() || lock.current) return;
    lock.current = true;
    setSending(true);
    setFailure("");
    try {
      await adminRequest(api, "POST", { action: "send", jid: current.jid, id: crypto.randomUUID(), text: draft.trim() });
      setDraft("");
    } catch (cause) { setFailure(describe(cause)); }
    finally {
      lock.current = false;
      setSending(false);
      setReload(value => value + 1);
    }
  }
  return <section className={s.panel}>
    <h2>Conversaciones</h2>
    <p className={s.hint}>Mensajes de texto individuales desde la vinculación, hasta 90 días. Se muestran los últimos 100 de cada chat.</p>
    {error && <p role="alert" className={s.error}>{error}</p>}
    <div className={w.inbox}>
      <aside>
        <label className={w.search}>Buscar conversación<input value={search} type="search" onChange={e => setSearch(e.target.value)}/></label>
        <ul>{chats?.map(chat => <li key={chat.jid}>
          <button type="button" aria-current={chat.jid === selected} disabled={sending} onClick={() => select(chat.jid)}>
            <strong>{chat.name}</strong><span>{chat.text}</span><time dateTime={chat.at}>{formatTime(chat.at)}</time>
          </button>
        </li>)}</ul>
        <p className={s.hint}>{!chats ? "Cargando mensajes…" : !chats.length ? search ? "Sin coincidencias." : "Aún no hay mensajes." : ""}</p>
      </aside>
      <div className={w.thread}>
        {!current ? <p className={s.hint}>Elegí una conversación para leerla y responder.</p> : <>
          <h3>{current.name}</h3>
          <div className={w.messages} ref={end} role="log" aria-label="Mensajes">
            {inbox?.messages.map(message => <article key={message.id} data-outgoing={message.outgoing}>
              <p>{message.text}</p><time dateTime={message.at}>{formatTime(message.at)}
                {message.outgoing && (message.state === "sent" ? " · Enviado" : " · Envío sin confirmar")}</time>
            </article>)}
          </div>
          {failure && <p className={s.error} role="alert">{failure}</p>}
          <form onSubmit={reply}>
            <textarea disabled={sending} required rows={2} value={draft} onChange={e => setDraft(e.target.value)} maxLength={3000} aria-label="Respuesta" placeholder="Escribí una respuesta"/>
            <button type="submit" disabled={sending || !draft.trim()} className={s.primary}><Send size={16}/>{sending ? "Enviando…" : "Enviar"}</button>
          </form>
        </>}
      </div>
    </div>
  </section>;
}
