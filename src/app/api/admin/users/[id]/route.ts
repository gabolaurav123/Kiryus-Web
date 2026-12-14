import { readJson } from "@/lib/crm/http";
import { assertCrmOrigin, crmFailure, crmJson, getCrmStore, requireAdmin } from "@/lib/crm/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    assertCrmOrigin(request);
    const { id } = await context.params;
    const input = await readJson(request, 4096);
    const actor = await requireAdmin(request);
    const store = await getCrmStore();
    return crmJson({ user: await store.team.update(id, input, actor.userId) });
  } catch (error) { return crmFailure(error); }
}
