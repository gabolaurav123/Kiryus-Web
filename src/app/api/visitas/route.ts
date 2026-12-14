import { siteConfig } from "@/lib/config";
import { isPostgresConfigured } from "@/lib/postgres";
import { forgetVisitor, recordVisit } from "@/lib/visits";

export const runtime = "nodejs";

function response(status: number) {
  return new Response(null, { status, headers: { "Cache-Control": "private, no-store" } });
}

function allowed(request: Request) {
  const origin = request.headers.get("origin");
  return Boolean(origin && request.headers.get("sec-fetch-site") !== "cross-site"
    && origin === new URL(siteConfig.url).origin);
}

export async function POST(request: Request) {
  if (!allowed(request)) return response(403);
  if (!isPostgresConfigured()) return response(204);
  try {
    return response(await recordVisit(request, async () => false));
  } catch { return response(503); }
}

export async function DELETE(request: Request) {
  if (!allowed(request)) return response(403);
  if (!isPostgresConfigured()) return response(204);
  try {
    await forgetVisitor(request);
    return response(204);
  } catch { return response(503); }
}
