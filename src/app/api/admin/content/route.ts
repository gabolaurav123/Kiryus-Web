import { crmFailure, crmJson, requireEditor } from "@/lib/crm/server";
import { getCmsStore } from "@/lib/cms/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireEditor(request);
    const store = await getCmsStore();
    return crmJson({ pages: await store.all() });
  } catch (error) {
    return crmFailure(error);
  }
}
