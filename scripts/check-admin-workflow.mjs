import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

// Exercise the normal editing workflow against the disposable production build
// started by check-crm. No authentication tokens leave that local process.
export async function checkAdminWorkflow(base, origin, ownerCookie) {
  assert.equal(new URL(base).hostname, "127.0.0.1");
  async function request(path, cookie, method = "GET", body) {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    if (body !== undefined) {
      headers.Origin = origin;
      headers["Content-Type"] = "application/json";
    }
    return fetch(base + path, {
      method, headers, redirect: "manual",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
  const editor = {
    name: "Edición de prueba",
    email: "editor-qa@example.com",
    role: "editor",
    password: randomBytes(24).toString("base64url"),
  };
  const created = await request("/api/admin/users", ownerCookie, "POST", editor);
  assert.equal(created.status, 201, "El responsable puede incorporar un editor");
  const { user } = await created.json();
  const login = await request("/api/admin/login", "", "POST", { email: editor.email, password: editor.password });
  assert.equal(login.status, 200);
  const editorCookie = login.headers.get("set-cookie")?.split(";")[0];
  assert.ok(editorCookie);
  assert.equal((await request("/api/admin/users", editorCookie)).status, 403);
  assert.equal((await request("/api/admin/leads", editorCookie)).status, 403);
  const content = await request("/api/admin/content", editorCookie);
  assert.equal(content.status, 200);
  const { pages } = await content.json();
  const home = pages.find(page => page.path === "/");
  assert.ok(home?.fields.length);
  const key = home.fields[0].key;
  const marker = "Un encuentro en Kiryus";
  const values = { ...home.published, [key]: marker };
  const route = "/api/admin/content/" + encodeURIComponent(home.id);
  const saved = await request(route, editorCookie, "PATCH", { action: "save", expectedVersion: home.version, values });
  assert.equal(saved.status, 200);
  const draft = (await saved.json()).page;
  assert.equal(draft.draft[key], marker);
  assert.equal((await (await request("/", "")).text()).includes(marker), false, "Un borrador es privado");
  const previewPath = "/?vista=borrador";
  const guestPreview = await request(previewPath, "");
  assert.ok(!(await guestPreview.text()).includes(marker), "La URL de vista previa protege el borrador");
  const editorPreview = await request(previewPath, editorCookie);
  assert.equal(editorPreview.status, 200);
  assert.ok((await editorPreview.text()).includes(marker), "El editor ve el borrador en la portada real");
  const conflict = await request(route, editorCookie, "PATCH", { action: "save", expectedVersion: home.version, values });
  assert.equal(conflict.status, 409, "Una pestaña antigua no reemplaza cambios recientes");
  const published = await request(route, ownerCookie, "PATCH", { action: "publish", expectedVersion: draft.version });
  assert.equal(published.status, 200);
  assert.ok((await (await request("/", "")).text()).includes(marker), "Publicar actualiza la portada real");
  const revoked = await request("/api/admin/users/" + user.id, ownerCookie, "PATCH", { active: false });
  assert.equal(revoked.status, 200);
  assert.equal((await request("/api/admin/content", editorCookie)).status, 401, "Desactivar revoca la sesión abierta");
  console.log("Panel verificado: alta, permisos, borrador, publicación real, edición simultánea y revocación.");
  return { userId: user.id, homeId: home.id, key, marker };
}
