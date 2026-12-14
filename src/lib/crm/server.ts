import "server-only";
import { isAbsolute, resolve } from "node:path";
import { NextResponse } from "next/server";
import { CrmError, CrmStore, SESSION_COOKIE, fingerprint, isPasswordHash } from "./core";
import { assertSameOrigin, readCookie } from "./http";
import { ownerPasswordHash } from "./credentials";
import { isPostgresConfigured } from "../postgres";
import { openPostgresCrm } from "./postgres-store";

const PRIVATE_HEADERS = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff" };

let bootHash: { key: string; value: string } | undefined;
function configuredHash(email: string) {
  const password = process.env.CRM_ADMIN_PASSWORD;
  if (!password) return process.env.CRM_ADMIN_PASSWORD_HASH || "";
  const key = fingerprint(email + ":" + password);
  if (bootHash?.key !== key) bootHash = { key, value: ownerPasswordHash(password, email) };
  return bootHash.value;
}

function configuration() {
  const production = process.env.NODE_ENV === "production";
  const directory = process.env.CRM_DATA_DIR || (!production ? resolve(process.cwd(), ".crm-data") : "");
  const email = (process.env.CRM_ADMIN_EMAIL || "").trim().toLowerCase();
  const passwordHash = configuredHash(email);
  const publicUrl = process.env.NEXT_PUBLIC_SITE_URL || (!production ? "http://localhost:3000" : "");
  if ((!isPostgresConfigured() && !isAbsolute(directory)) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !isPasswordHash(passwordHash)) return null;
  try {
    const url = new URL(publicUrl);
    if (production && url.protocol !== "https:") return null;
    if (!production && url.protocol !== "https:" && url.protocol !== "http:") return null;
    return { directory, email, passwordHash, origin: url.origin, credentialVersion: fingerprint(`${email}:${passwordHash}`) };
  } catch { return null; }
}

export function isAdminConfigured() { return configuration() !== null; }

export function isCrmConfigured() {
  return process.env.CRM_LEADS_ENABLED === "true" && isAdminConfigured();
}

export function getCrmConfiguration() {
  const config = configuration();
  if (!config) throw new CrmError(503, "El panel todavía no está configurado.");
  return config;
}

const globalCrm = globalThis as typeof globalThis & {
  __kiryusCrm?: { path: string; version: string; store: CrmStore };
  __kiryusPgCrm?: { version: string; store: ReturnType<typeof openPostgresCrm> };
};
export async function getCrmStore() {
  const config = getCrmConfiguration();
  if (isPostgresConfigured()) {
    if (globalCrm.__kiryusPgCrm?.version !== config.credentialVersion) {
      const store = openPostgresCrm(config.email, config.passwordHash).catch(error => {
        if (globalCrm.__kiryusPgCrm?.store === store) globalCrm.__kiryusPgCrm = undefined;
        throw error;
      });
      globalCrm.__kiryusPgCrm = { version: config.credentialVersion, store };
    }
    return globalCrm.__kiryusPgCrm.store;
  }
  const path = resolve(config.directory, "kiryus-crm.sqlite");
  if (!globalCrm.__kiryusCrm || globalCrm.__kiryusCrm.path !== path || globalCrm.__kiryusCrm.version !== config.credentialVersion) {
    const store = new CrmStore(path);
    try { store.team.syncOwner(config.email, config.passwordHash); }
    catch (error) { store.close(); throw error; }
    globalCrm.__kiryusCrm?.store.close();
    globalCrm.__kiryusCrm = { path, store, version: config.credentialVersion };
  }
  return globalCrm.__kiryusCrm.store;
}

export async function getCrmSession(token?: string) {
  const config = configuration();
  if (!config || !token) return null;
  return (await getCrmStore()).team.session(token);
}

export async function requireTeam(request: Request) {
  const session = await getCrmSession(readCookie(request, SESSION_COOKIE));
  if (!session) throw new CrmError(401, "Inicia sesión para acceder al panel.");
  return session;
}

export async function requireAdmin(request: Request) {
  const session = await requireTeam(request);
  if (session.role !== "admin") throw new CrmError(403, "Necesitas una cuenta administradora.");
  return session;
}

export async function requireSales(request: Request) {
  const session = await requireTeam(request);
  if (session.role === "editor") throw new CrmError(403, "Necesitas acceso a ventas.");
  return session;
}

export async function requireEditor(request: Request) {
  const session = await requireTeam(request);
  if (session.role === "sales") throw new CrmError(403, "Necesitas acceso editorial.");
  return session;
}

export async function requireLeadsAdmin(request: Request, adminOnly = false) {
  const session = adminOnly ? await requireAdmin(request) : await requireSales(request);
  if (!isCrmConfigured()) throw new CrmError(403, "Las consultas se atienden por WhatsApp.");
  return session;
}

export function assertCrmOrigin(request: Request, required = true) {
  assertSameOrigin(request, getCrmConfiguration().origin, required);
}

export function requestRateKey(request: Request) {
  // Only opt in after confirming the host overwrites client-supplied proxy headers.
  if (process.env.CRM_TRUST_PROXY_HEADERS !== "true") return "shared";
  const value = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return value && value.length <= 64 && /^[a-fA-F0-9.:]+$/.test(value) ? value : "shared";
}

export function crmJson(data: unknown, status = 200) { return NextResponse.json(data, { status, headers: PRIVATE_HEADERS }); }
export function crmCsv(csv: string) {
  return new NextResponse(csv, { headers: { ...PRIVATE_HEADERS, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="kiryus-consultas-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
export function crmFailure(error: unknown) {
  if (error instanceof CrmError) return crmJson({ error: error.message, ...(error.errors ? { errors: error.errors } : {}) }, error.status);
  console.error("CRM request failed", error instanceof Error ? error.name : "UnknownError");
  return crmJson({ error: "No pudimos completar la operación. Vuelve a intentarlo." }, 503);
}

export function setSessionCookie(response: NextResponse, token: string, maxAge: number) {
  response.cookies.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge });
}

export { SESSION_COOKIE, SESSION_SECONDS } from "./core";
