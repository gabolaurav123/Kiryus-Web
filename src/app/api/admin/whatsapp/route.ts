import { CrmError } from "@/lib/crm/errors";
import { readJson } from "@/lib/crm/http";
import { assertCrmOrigin, crmFailure, crmJson, requireAdmin } from "@/lib/crm/server";

export const runtime = "nodejs";

async function bridge(path: string, body?: object) {
  const port = Number(process.env.WHATSAPP_BRIDGE_PORT);
  const token = process.env.WHATSAPP_BRIDGE_TOKEN;
  if (!token || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new CrmError(503, "La vinculación de WhatsApp requiere el servidor de producción y el almacenamiento configurado.");
  }
  const response = await fetch("http://127.0.0.1:" + port + path, {
    method: body ? "POST" : "GET",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
    redirect: "error", cache: "no-store",
  });
  const result = await response.json();
  if (!response.ok) throw new CrmError(response.status === 401 ? 503 : response.status, result.error || "Revisá la conexión de WhatsApp.");
  return crmJson(result);
}

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    assertCrmOrigin(request, false);
    const params = new URL(request.url).searchParams;
    if (params.get("view") !== "chats") return await bridge("/status");
    return await bridge("/chats?jid=" + encodeURIComponent(params.get("jid") || ""));
  } catch (error) { return crmFailure(error); }
}

export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    assertCrmOrigin(request);
    const data = await readJson(request);
    if (!data || typeof data !== "object" || !("action" in data)) throw new CrmError(400, "Falta la acción.");
    switch (data.action) {
      case "connect":
      case "reconnect":
      case "disconnect":
      case "send":
        return await bridge("/" + data.action, data);
      default:
        throw new CrmError(400, "Acción desconocida.");
    }
  } catch (error) { return crmFailure(error); }
}
