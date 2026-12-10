import { readJson } from "@/lib/crm/http";
import { assertCrmOrigin, crmFailure, crmJson, getCrmStore, requireAdmin } from "@/lib/crm/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  try {
    requireAdmin(request);
    return crmJson({ users: getCrmStore().team.list() });
  } catch (error) { return crmFailure(error); }
}

export async function POST(request: Request) {
  try {
    assertCrmOrigin(request);
    const input = await readJson(request, 4096);
    requireAdmin(request);
    return crmJson({ user: getCrmStore().team.create(input) }, 201);
  } catch (error) { return crmFailure(error); }
}
