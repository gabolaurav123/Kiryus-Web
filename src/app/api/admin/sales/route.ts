import { assertCrmOrigin, crmFailure, crmJson, requireSales } from "@/lib/crm/server";
import { readJson } from "@/lib/crm/http";
import { catalogDb, saveSale } from "@/lib/catalog/store";
import type { Sale } from "@/lib/catalog/types";

export async function GET(request: Request) {
  try {
    const session = await requireSales(request);
    const sql = await catalogDb();
    const sales = session.role === "admin" ? await sql<Sale[]>`SELECT * FROM sales ORDER BY created DESC`
      : await sql<Sale[]>`SELECT * FROM sales WHERE seller_id=${session.userId} ORDER BY created DESC`;
    return crmJson({sales});
  } catch(error) { return crmFailure(error); }
}
export async function POST(request: Request) {
  try {
    assertCrmOrigin(request);
    const session = await requireSales(request);
    return crmJson({sale:await saveSale(await readJson(request),session.email,session.userId,session.role === "admin")});
  } catch(error) { return crmFailure(error); }
}
