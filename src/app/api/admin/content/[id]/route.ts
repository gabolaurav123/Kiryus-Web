import { assertCrmOrigin, crmFailure, crmJson, requireTeam } from "@/lib/crm/server";
import { readJson } from "@/lib/crm/http";
import { getCmsStore } from "@/lib/cms/server";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const editor = requireTeam(request);
    assertCrmOrigin(request);
    const { id } = await context.params;
    const input = await readJson(request, 32768);
    return crmJson({ page: getCmsStore().change(id, input, editor.email) });
  } catch (error) {
    return crmFailure(error);
  }
}
