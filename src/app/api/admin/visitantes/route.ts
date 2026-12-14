import { crmFailure, crmJson, requireAdmin } from "@/lib/crm/server";
import { getVisitReport, getVisitSummary } from "@/lib/visits";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    if (new URL(request.url).searchParams.has("resumen")) return crmJson(await getVisitSummary());
    return crmJson(await getVisitReport(request.url));
  } catch (error) { return crmFailure(error); }
}
