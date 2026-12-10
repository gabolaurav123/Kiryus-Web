import { parseLeadFilters } from "@/lib/crm/http";
import { assertCrmOrigin, crmCsv, crmFailure, getCrmStore, requireLeadsAdmin } from "@/lib/crm/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try {
    requireLeadsAdmin(request); assertCrmOrigin(request, false);
    return crmCsv(getCrmStore().exportCsv(parseLeadFilters(request)));
  } catch (error) { return crmFailure(error); }
}
