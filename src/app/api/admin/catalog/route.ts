import { assertCrmOrigin, crmFailure, crmJson, requireEditor, requireTeam } from "@/lib/crm/server";
import { readJson } from "@/lib/crm/http";
import { catalogDb, saveItem } from "@/lib/catalog/store";
import type { Item } from "@/lib/catalog/types";

export async function GET(request: Request) {
  try {
    const session = await requireTeam(request);
    const sql = await catalogDb();
    const items = session.role === "sales"
      ? await sql<Item[]>`SELECT * FROM catalog WHERE status='published' AND kind NOT IN ('articulo','seccion') ORDER BY title`
      : await sql<Item[]>`SELECT * FROM catalog ORDER BY updated DESC`;
    return crmJson({ items });
  } catch(error) { return crmFailure(error); }
}
export async function POST(request: Request) {
  try {
    assertCrmOrigin(request);
    const session = await requireEditor(request);
    return crmJson({ item: await saveItem(await readJson(request, 131072), session.email) });
  } catch(error) { return crmFailure(error); }
}
