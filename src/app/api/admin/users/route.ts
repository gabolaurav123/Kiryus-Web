import { readJson } from "@/lib/crm/http";
import { assertCrmOrigin, crmFailure, crmJson, getCrmStore, requireAdmin } from "@/lib/crm/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const store = await getCrmStore();
    return crmJson({ users: await store.team.list() });
  } catch (error) { return crmFailure(error); }
}

export async function POST(request: Request) {
  try {
    assertCrmOrigin(request);
    const input = await readJson(request, 4096);
    await requireAdmin(request);
    const store = await getCrmStore();
    return crmJson({ user: await store.team.create(input) }, 201);
  } catch (error) { return crmFailure(error); }
}
