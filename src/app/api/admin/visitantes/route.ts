import { crmFailure, crmJson, requireAdmin } from "@/lib/crm/server";
import { getVisitReport } from "@/lib/visits";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return crmJson(await getVisitReport(request.url));
  } catch (error) { return crmFailure(error); }
}
