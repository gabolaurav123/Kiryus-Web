import { CrmError } from "@/lib/crm/core";
import { readJson } from "@/lib/crm/http";
import { assertCrmOrigin, crmFailure, crmJson, getCrmStore, requireLeadsAdmin } from "@/lib/crm/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  try {
    await requireLeadsAdmin(request);
    const { id } = await context.params;
    const store = await getCrmStore();
    const lead = await store.getLead(id);
    if (!lead) throw new CrmError(404, "La consulta ya no existe.");
    return crmJson({ lead });
  } catch (error) { return crmFailure(error); }
}
export async function PATCH(request: Request, context: Context) {
  try {
    assertCrmOrigin(request);
    await requireLeadsAdmin(request);
    const { id } = await context.params;
    const store = await getCrmStore();
    return crmJson({ lead: await store.updateLead(id, await readJson(request, 12_288)) });
  } catch (error) { return crmFailure(error); }
}
export async function DELETE(request: Request, context: Context) {
  try {
    assertCrmOrigin(request);
    await requireLeadsAdmin(request, true);
    const { id } = await context.params;
    const store = await getCrmStore();
    await store.deleteLead(id);
    return crmJson({ ok: true });
  } catch (error) { return crmFailure(error); }
}
