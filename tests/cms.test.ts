import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { cmsDefinitions } from "../src/lib/cms/schema";
import { createPublicReader } from "../src/lib/cms/public-reader";
import { CmsStore } from "../src/lib/cms/store";
import { CrmError } from "../src/lib/crm/errors";

const status = (code: number) => (error: unknown) => error instanceof CrmError && error.status === code;

test("la lectura pública mantiene los textos durante un fallo y recupera la versión vigente", () => {
  const store = new CmsStore(":memory:");
  try {
    let unavailable = true;
    let warnings = 0;
    const read = createPublicReader(id => {
      if (unavailable) throw new Error("No se puede leer el almacenamiento");
      return store.published(id);
    }, () => { warnings++; });
    const original = store.published("inicio");
    assert.deepEqual(read("inicio"), original);
    const first = { ...original, intro: "Primera publicación" };
    const second = { ...original, intro: "Segunda publicación" };
    store.change("inicio", { action: "save", expectedVersion: 0, values: first }, "Ana");
    store.change("inicio", { action: "publish", expectedVersion: 1 }, "Ana");
    unavailable = false;
    assert.deepEqual(read("inicio"), first);
    store.change("inicio", { action: "save", expectedVersion: 2, values: second }, "Ana");
    unavailable = true;
    assert.deepEqual(read("inicio"), first);
    assert.deepEqual(read("contacto"), store.published("contacto"));
    assert.equal(warnings, 1);
    store.change("inicio", { action: "publish", expectedVersion: 3 }, "Ana");
    unavailable = false;
    assert.deepEqual(read("inicio"), second);
    assert.throws(() => read("desconocida"), status(404));
  } finally { store.close(); }
});

test("las páginas editables tienen valores iniciales completos y un destino único", () => {
  const store = new CmsStore(":memory:");
  try {
    const pages = store.all();
    assert.equal(new Set(pages.map(page => page.id)).size, pages.length);
    assert.equal(new Set(pages.map(page => page.path)).size, pages.length);
    for (const definition of cmsDefinitions) {
      const page = store.page(definition.id);
      assert.equal(page.draft, null);
      assert.equal(page.version, 0);
      assert.deepEqual(page.history, []);
      assert.deepEqual(store.published(page.id), definition.defaults);
      assert.deepEqual(Object.keys(page.published), definition.fields.map(field => field.key));
      for (const field of definition.fields) {
        assert.ok(page.published[field.key].trim().length > 0, page.id + "/" + field.key);
        assert.ok(page.published[field.key].length <= field.maxLength, page.id + "/" + field.key);
      }
    }
    assert.throws(() => store.page("desconocida"), status(404));
  } finally { store.close(); }
});

test("borradores, publicaciones, descartes y restauraciones sobreviven un reinicio", () => {
  const directory = mkdtempSync(join(tmpdir(), "kiryus-cms-"));
  const file = join(directory, "editorial.sqlite");
  const initial = new CmsStore(file);
  const original = initial.published("inicio");
  const updated = { ...original, intro: "Primera versión publicada" };
  try {
    const saved = initial.change("inicio", { action: "save", expectedVersion: 0, values: updated }, "María");
    assert.deepEqual(saved.published, original);
    assert.deepEqual(saved.draft, updated);
    assert.deepEqual(initial.published("inicio"), original);
  } finally { initial.close(); }
  const reopened = new CmsStore(file);
  try {
    assert.deepEqual(reopened.page("inicio").draft, updated);
    assert.deepEqual(reopened.change("inicio", { action: "publish", expectedVersion: 1 }, "Carlos").published, updated);
    assert.equal(reopened.page("inicio").draft, null);
    reopened.change("inicio", { action: "restore", revision: 0, expectedVersion: 2 }, "María");
    assert.deepEqual(reopened.published("inicio"), updated);
    assert.deepEqual(reopened.page("inicio").draft, original);
    reopened.change("inicio", { action: "publish", expectedVersion: 3 }, "María");
    assert.deepEqual(reopened.published("inicio"), original);
    reopened.change("inicio", { action: "restore", revision: 2, expectedVersion: 4 }, "Carlos");
    assert.deepEqual(reopened.published("inicio"), original);
    assert.deepEqual(reopened.page("inicio").draft, updated);
    const discarded = reopened.change("inicio", { action: "discard", expectedVersion: 5 }, "María");
    assert.equal(discarded.draft, null);
    assert.deepEqual(discarded.published, original);
    assert.deepEqual(discarded.history.map(entry => entry.action), ["discard", "restore", "publish", "restore", "publish", "save"]);
    assert.equal(discarded.history[4].by, "Carlos");
    assert.ok(Number.isFinite(Date.parse(discarded.history[0].at)));
  } finally { reopened.close(); }
  const final = new CmsStore(file);
  try {
    assert.equal(final.page("inicio").version, 6);
    assert.equal(final.page("inicio").history.length, 6);
    assert.deepEqual(final.published("inicio"), original);
  } finally {
    final.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("dos sesiones no pueden sobrescribir cambios ni publicar sobre una versión anterior", () => {
  const directory = mkdtempSync(join(tmpdir(), "kiryus-cms-"));
  const file = join(directory, "editorial.sqlite");
  const first = new CmsStore(file);
  const second = new CmsStore(file);
  try {
    const values = first.published("contacto");
    const original = second.page("contacto");
    first.change("contacto", { action: "save", expectedVersion: 0, values: { ...values, intro: "Nuevo texto" } }, "Ana");
    for (const action of ["save", "publish", "restore", "discard"]) {
      assert.throws(() => second.change("contacto", { action, values, revision: 0, expectedVersion: original.version }, "Juan"), status(409));
    }
    assert.equal(first.page("contacto").version, 1);
    assert.equal(second.page("contacto").draft?.intro, "Nuevo texto");
    assert.deepEqual(second.published("contacto"), values);
  } finally {
    first.close();
    second.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("los cambios inválidos no generan historial ni escrituras parciales", () => {
  const store = new CmsStore(":memory:");
  try {
    const values = store.published("contacto");
    for (const bad of [
      { action: "save", values: {} },
      { action: "save", values: { ...values, title: "   " } },
      { action: "save", values: { ...values, title: "a".repeat(101) } },
      { action: "save", values: { ...values, markup: "<b>otro</b>" } },
      { action: "publish" }, { action: "discard" }, { action: "restore", revision: -1 },
      { action: "crear" },
    ]) {
      assert.throws(() => store.change("contacto", { ...bad, expectedVersion: 0 }, "Ana"), status(400));
    }
    assert.throws(() => store.change("contacto", { action: "restore", expectedVersion: 0, revision: 7 }, "Ana"), status(404));
    assert.throws(() => store.change("contacto", { action: "save", values }, "Ana"), status(400));
    assert.deepEqual(store.page("contacto").history, []);
    assert.deepEqual(store.published("contacto"), values);
  } finally { store.close(); }
});
