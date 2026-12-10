import "server-only";
import { resolve } from "node:path";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getCrmConfiguration, getCrmSession, isAdminConfigured, SESSION_COOKIE } from "../crm/server";
import { getDefinition } from "./schema";
import { createPublicReader } from "./public-reader";
import { CmsStore } from "./store";
import type { CmsSearchParams } from "./types";

const cmsRuntime = globalThis as typeof globalThis & {
  __kiryusEditorial?: { path: string; store: CmsStore };
  __kiryusPublicReader?: { directory: string; read: ReturnType<typeof createPublicReader> };
};

export function getCmsStore() {
  const path = resolve(getCrmConfiguration().directory, "kiryus-editorial.sqlite");
  if (!cmsRuntime.__kiryusEditorial || cmsRuntime.__kiryusEditorial.path !== path) {
    const store = new CmsStore(path);
    cmsRuntime.__kiryusEditorial?.store.close();
    cmsRuntime.__kiryusEditorial = { path, store };
  }
  return cmsRuntime.__kiryusEditorial.store;
}

function readPublic(id: string) {
  const { directory } = getCrmConfiguration();
  if (cmsRuntime.__kiryusPublicReader?.directory !== directory) {
    cmsRuntime.__kiryusPublicReader = { directory, read: createPublicReader(page => getCmsStore().published(page)) };
  }
  return cmsRuntime.__kiryusPublicReader.read(id);
}

/** Only the authenticated preview branch can read unpublished values. */
export async function pageContent(id: string, searchParams: CmsSearchParams) {
  const preview = (await searchParams).vista === "borrador";
  if (preview) {
    const session = getCrmSession((await cookies()).get(SESSION_COOKIE)?.value);
    if (!session) notFound();
    const page = getCmsStore().page(id);
    return page.draft ?? page.published;
  }
  if (!isAdminConfigured()) return getDefinition(id).defaults;
  return readPublic(id);
}
