import { assertCrmOrigin, getCrmConfiguration, requireAdmin, requireSales } from "../crm/server";
import { ensureKiryusSchema, getKiryusSql } from "../postgres";
import { ingest, fromMessage } from "./intake.mjs";

export const brand = "kiryus";
export async function authorize(request:Request, owner:boolean) {
  if (request.method !== "GET") assertCrmOrigin(request);
  return (owner ? await requireAdmin(request) : await requireSales(request)).role === "admin";
}
export async function origin() { return getCrmConfiguration().origin; }
export async function database() {
  await ensureKiryusSchema();
  return getKiryusSql();
}
export async function syncWebsite(sql:ReturnType<typeof getKiryusSql>) {
  const [check] = await sql`SELECT to_regclass('leads') AS leads`;
  if (!check.leads) return false;
  const rows = await sql`SELECT id,fields FROM leads WHERE NOT EXISTS (SELECT 1 FROM crm_links WHERE
    key=encode(sha256(convert_to('Web/' || leads.id,'UTF8')),'hex')) ORDER BY created_at LIMIT 100`;
  for (const item of rows) {
    const f = JSON.parse(item.fields);
    await ingest(sql, {channel:"Web",record:item.id,data:{...f,country:fromMessage(f.message).country,name:[f.firstName,f.lastName].join(" "),notes:[f.interest,f.village].filter(Boolean).join(" · ")}});
  }
  return rows.length === 100;
}
