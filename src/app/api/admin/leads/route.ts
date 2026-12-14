import { parseLeadFilters } from "@/lib/crm/http";
import { crmFailure, crmJson, getCrmStore, requireLeadsAdmin } from "@/lib/crm/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    await requireLeadsAdmin(request);
    const store = await getCrmStore();
    return crmJson(await store.listLeads(parseLeadFilters(request)));
  } catch (error) { return crmFailure(error); }
}
