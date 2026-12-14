import { assertCrmOrigin, crmFailure, crmJson, requireEditor } from "@/lib/crm/server";
import { readJson } from "@/lib/crm/http";
import { getCmsStore } from "@/lib/cms/server";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const editor = await requireEditor(request);
    assertCrmOrigin(request);
    const { id } = await context.params;
    const input = await readJson(request, 32768);
    const store = await getCmsStore();
    return crmJson({ page: await store.change(id, input, editor.email) });
  } catch (error) {
    return crmFailure(error);
  }
}
