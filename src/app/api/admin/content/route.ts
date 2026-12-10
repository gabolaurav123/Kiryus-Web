import { crmFailure, crmJson, requireTeam } from "@/lib/crm/server";
import { getCmsStore } from "@/lib/cms/server";

export const runtime = "nodejs";

export function GET(request: Request) {
  try {
    requireTeam(request);
    return crmJson({ pages: getCmsStore().all() });
  } catch (error) {
    return crmFailure(error);
  }
}
