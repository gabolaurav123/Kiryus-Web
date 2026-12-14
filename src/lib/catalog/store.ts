import "server-only";
import { randomUUID } from "node:crypto";
import { herbalBook } from "@/content/botiquin-herbal";
import { CrmError } from "@/lib/crm/errors";
import { getKiryusSql, ensureKiryusSchema, isPostgresConfigured } from "@/lib/postgres";
import { currencies, herbalId, kinds, states, saleable, type Item, type Sale } from "./types";

const herbal: Item = {
  id: herbalId, kind: "ebook", title: herbalBook.name, summary: "Tu botiquín natural, ahora en formato digital.",
  body: "Una guía práctica para conocer plantas medicinales, sus usos tradicionales, preparaciones y precauciones. Ideal para incorporar el conocimiento herbario a tu vida cotidiana de forma más consciente y organizada.",
  date: "", location: "", link: herbalBook.checkoutUrl, price: 45000, currency: herbalBook.currency,
  status: "published", stock: null, author: "Comunidad Kiryus", version: 1, updated: "",
};
let ready: Promise<unknown> | undefined;
export async function catalogDb() {
  if (!isPostgresConfigured()) throw new CrmError(503, "El inventario requiere una conexión a PostgreSQL.");
  await ensureKiryusSchema();
  const sql = getKiryusSql();
  ready ??= sql.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(hashtext('kiryus:catalog'))`;
    await tx`CREATE TABLE IF NOT EXISTS catalog (
      id text PRIMARY KEY, kind text NOT NULL, status text NOT NULL, title text NOT NULL, summary text NOT NULL,
      body text NOT NULL, link text NOT NULL, date text NOT NULL, location text NOT NULL,
      price double precision, currency text NOT NULL, stock integer CHECK (stock >= 0),
      version integer NOT NULL, updated text NOT NULL, author text NOT NULL)`;
    await tx`CREATE TABLE IF NOT EXISTS sales (
      id uuid PRIMARY KEY, item text NOT NULL REFERENCES catalog(id), title text NOT NULL, buyer text NOT NULL,
      email text NOT NULL, phone text NOT NULL, seller text NOT NULL, seller_id text NOT NULL, units integer CHECK (units > 0),
      total double precision NOT NULL, currency text NOT NULL, notes text NOT NULL, created text NOT NULL,
      cancelled boolean NOT NULL DEFAULT false)`;
    await tx`ALTER TABLE sales ADD COLUMN IF NOT EXISTS seller_id text`;
    await tx`INSERT INTO catalog ${tx(herbal)} ON CONFLICT (id) DO NOTHING`;
  }).catch(error => { ready = undefined; throw error; });
  await ready;
  return sql;
}

export async function publishedItems(): Promise<Item[]> {
  if (!isPostgresConfigured()) return [herbal];
  try {
    const sql = await catalogDb();
    return await sql<Item[]>`SELECT * FROM catalog WHERE status='published' ORDER BY updated DESC`;
  } catch {
    console.warn("No se pudo cargar el catálogo público de Kiryus.");
    return [];
  }
}
function field(value: unknown, length: number, required = false) {
  if (typeof value !== "string" || value.trim().length > length || (required && !value.trim()))
    throw new CrmError(400, "Revisá los campos obligatorios y su extensión.");
  return value.trim();
}
function numberField(value: unknown, whole: boolean) {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > (whole ? 1000000 : 1e10) || (whole && !Number.isInteger(value)))
    throw new CrmError(400, "Revisá el precio y la cantidad.");
  return whole ? value : Math.round(value * 100) / 100;
}
export function objectInput(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new CrmError(400, "Faltan datos.");
  return input as Record<string, unknown>;
}
export async function saveItem(input: unknown, author: string) {
  const data = objectInput(input);
  const id = field(data.id, 64) || randomUUID();
  const kind = field(data.kind, 30) as Item["kind"];
  const status = field(data.status, 20) as Item["status"];
  const currency = field(data.currency, 3);
  const date = field(data.date, 16);
  const link = field(data.link, 1200);
  if (!Object.hasOwn(kinds, kind) || !Object.hasOwn(states, status) || !currencies.includes(currency))
    throw new CrmError(400, "Elegí el tipo, la visibilidad y la moneda.");
  if (link && (!URL.canParse(link) || new URL(link).protocol !== "https:" || new URL(link).username || new URL(link).password))
    throw new CrmError(400, "El enlace debe empezar por https:// y ser válido.");
  if ((kind === "evento" && status === "published" && !date) || (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)))
    throw new CrmError(400, "Indicá la fecha del evento.");
  if (id === herbalId && kind !== "ebook") throw new CrmError(400, "Conservá el tipo de la guía destacada.");
  const values = {
    kind, title: field(data.title,150,true), summary: field(data.summary,480,status === "published"),
    body: field(data.body,30000), date, location: field(data.location,200), link, currency,
    price: saleable(kind) ? numberField(data.price,false) : null, stock: saleable(kind) ? numberField(data.stock,true) : null,
    author, updated: new Date().toISOString(), status,
  };
  const sql = await catalogDb();
  if (!data.id) {
    const [created] = await sql<Item[]>`INSERT INTO catalog ${sql({ ...values, id, version: 1 })} RETURNING *`;
    return created;
  }
  if (!Number.isSafeInteger(data.version)) throw new CrmError(400,"Falta la versión de esta ficha.");
  const [item] = await sql<Item[]>`UPDATE catalog SET ${sql(values)},version=version+1
    WHERE id=${id} AND version=${Number(data.version)} RETURNING *`;
  if (!item) throw new CrmError(409,"La ficha o sus existencias cambiaron. Actualizá la lista antes de guardar.");
  return item;
}

export async function saveSale(input: unknown, seller: string, sellerId: string, admin: boolean) {
  const data = objectInput(input);
  const id = field(data.id,36,true);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))
    throw new CrmError(400, "Identificador de venta inválido.");
  const sql = await catalogDb();
  return sql.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(hashtext(${"sale:" + id}))`;
    const [old] = await tx<Sale[]>`SELECT * FROM sales WHERE id=${id} FOR UPDATE`;
    if (data.action === "cancel") {
      if (!admin) throw new CrmError(403, "Solo administración puede anular una venta.");
      if (!old) throw new CrmError(404, "Venta inexistente.");
      if (!old.cancelled) {
        await tx`UPDATE sales SET cancelled=true WHERE id=${id}`;
        await tx`UPDATE catalog SET stock=stock+${old.units}, version=version+1 WHERE id=${old.item} AND stock IS NOT NULL`;
      }
      return { ...old, cancelled:true };
    }
    const item = field(data.item,64,true);
    const units = numberField(data.units,true);
    const email = field(data.email,254).toLowerCase();
    const phone = field(data.phone,35);
    const buyer = field(data.buyer,130,true);
    const notes = field(data.notes,1000);
    if (!units || (!phone && !email) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || (phone && (!/^[+0-9 ().-]{6,35}$/.test(phone) || phone.replace(/\D/g,'').length < 6)))
      throw new CrmError(400,"Indicá las unidades y un correo o teléfono de contacto válido.");
    if (old) {
      if (old.seller_id !== sellerId || old.item !== item || old.units !== units || old.email !== email || old.phone !== phone || old.buyer !== buyer || old.notes !== notes)
        throw new CrmError(409, "Este identificador ya se usó en otra venta.");
      return old;
    }
    const [product] = await tx<Item[]>`SELECT * FROM catalog WHERE id=${item} AND status='published' FOR UPDATE`;
    if (!product || !saleable(product.kind) || product.price === null || product.version !== data.version)
      throw new CrmError(409, "Revisá la disponibilidad y el precio actualizado del producto.");
    if (product.stock !== null) {
      if (units > product.stock) throw new CrmError(409,"No quedan suficientes unidades o plazas.");
      await tx`UPDATE catalog SET stock=stock-${units},version=version+1 WHERE id=${item}`;
    }
    const total = Math.round(product.price * units * 100) / 100;
    if (total > 1e12) throw new CrmError(400,"El importe supera el máximo por operación.");
    const row = {id,item,title:product.title,units,total,currency:product.currency,buyer,email,phone,notes,seller,seller_id:sellerId,created:new Date().toISOString()};
    const [sale] = await tx<Sale[]>`INSERT INTO sales ${tx(row)} RETURNING *`;
    return sale;
  });
}
