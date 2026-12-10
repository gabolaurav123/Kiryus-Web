import { parseLeadFilters } from "@/lib/crm/http";
import { crmFailure, crmJson, getCrmStore, requireLeadsAdmin } from "@/lib/crm/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  try { requireLeadsAdmin(request); return crmJson(getCrmStore().listLeads(parseLeadFilters(request))); } catch (error) { return crmFailure(error); }
}
