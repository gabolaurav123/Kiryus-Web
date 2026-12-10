import { CrmError } from "@/lib/crm/core";
import { readCookie, readJson } from "@/lib/crm/http";
import { SESSION_COOKIE, SESSION_SECONDS, assertCrmOrigin, crmFailure, crmJson, getCrmConfiguration, getCrmStore, requestRateKey, setSessionCookie } from "@/lib/crm/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    assertCrmOrigin(request);
    const config = getCrmConfiguration(); const store = getCrmStore();
    store.consumeLimits([{ key: "login:all", maximum: 30, windowSeconds: 900 }, { key: `login:network:${requestRateKey(request)}`, maximum: 5, windowSeconds: 900 }]);
    const input = await readJson(request, 2048);
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new CrmError(400, "Introduce tu correo y contraseña.");
    const data = input as Record<string, unknown>;
    if (typeof data.email !== "string" || data.email.length > 254 || typeof data.password !== "string" || data.password.length > 256) throw new CrmError(400, "Introduce tu correo y contraseña.");
    const { token, session } = store.team.login(data.email, data.password, config.passwordHash);
    store.team.logout(readCookie(request, SESSION_COOKIE));
    const response = crmJson(session);
    setSessionCookie(response, token, SESSION_SECONDS);
    return response;
  } catch (error) { return crmFailure(error); }
}
