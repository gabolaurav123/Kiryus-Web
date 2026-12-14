import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { CrmError } from "../crm/errors";
import { cmsDefinitions, getDefinition } from "./schema";
import type { CmsDefinition, CmsEntry, CmsPage, CmsValues } from "./types";

export type PageRow = { version: number; published: string; draft: string | null };

export function valuesFor(definition: CmsDefinition, stored?: string | null): CmsValues {
  const values = stored ? JSON.parse(stored) as CmsValues : {};
  return Object.fromEntries(definition.fields.map(({ key }) => [key, values[key] ?? definition.defaults[key]]));
}

function validateDraft(definition: CmsDefinition, input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new CrmError(400, "Faltan los campos de la página.");
  const values = input as Record<string, unknown>;
  if (Object.keys(values).some((key) => !Object.hasOwn(definition.defaults, key))) throw new CrmError(400, "La página contiene campos desconocidos.");
  const result: CmsValues = {};
  for (const field of definition.fields) {
    const value = values[field.key];
    if (typeof value !== "string" || !value.trim() || value.length > field.maxLength) throw new CrmError(400, `Revisa «${field.label}» (entre 1 y ${field.maxLength} caracteres).`);
    result[field.key] = value.trim();
  }
  return result;
}

export function asCmsPage(definition: CmsDefinition, row: PageRow | undefined, history: CmsEntry[]): CmsPage {
  return {
    id: definition.id, path: definition.path, label: definition.label, fields: definition.fields,
    version: row?.version ?? 0, history,
    published: valuesFor(definition, row?.published),
    draft: row?.draft ? valuesFor(definition, row.draft) : null,
  };
}

export function readChange(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new CrmError(400, "Operación inválida.");
  const { action, expectedVersion, values, revision } = input as Record<string, unknown>;
  if (!Number.isSafeInteger(expectedVersion) || (expectedVersion as number) < 0) throw new CrmError(400, "Falta la versión del contenido.");
  if (action === "restore" && (!Number.isSafeInteger(revision) || (revision as number) < 0)) throw new CrmError(400, "Selecciona una versión publicada.");
  if (action !== "save" && action !== "publish" && action !== "discard" && action !== "restore") throw new CrmError(400, "Operación de contenido desconocida.");
  return { action, expectedVersion: expectedVersion as number, values, revision: action === "restore" ? revision as number : 0 };
}

export function changePage(definition: CmsDefinition, row: PageRow | undefined, change: ReturnType<typeof readChange>, previous?: string) {
  const version = row?.version ?? 0;
  if (version !== change.expectedVersion) throw new CrmError(409, "Otra persona cambió esta página. Actualiza el editor y revisa sus cambios antes de guardar.");
  let published = valuesFor(definition, row?.published);
  let draft = row?.draft ? valuesFor(definition, row.draft) : null;
  switch (change.action) {
    case "save":
      draft = validateDraft(definition, change.values);
      break;
    case "publish":
      if (!draft) throw new CrmError(400, "Guarda un borrador antes de publicar.");
      published = draft;
      draft = null;
      break;
    case "discard":
      if (!draft) throw new CrmError(400, "No hay borrador para descartar.");
      draft = null;
      break;
    case "restore":
      if (change.revision !== 0 && !previous) throw new CrmError(404, "No encontramos esa publicación.");
      draft = valuesFor(definition, previous);
      break;
  }
  return { version: version + 1, published: JSON.stringify(published), draft: draft ? JSON.stringify(draft) : null };
}

export class CmsStore {
  private readonly db: DatabaseSync;

  constructor(file: string) {
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(file);
    this.db.exec(`
      PRAGMA journal_mode=WAL;
      PRAGMA synchronous=FULL;
      PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS pages (
        id TEXT PRIMARY KEY, version INTEGER NOT NULL, published TEXT NOT NULL, draft TEXT
      );
      CREATE TABLE IF NOT EXISTS revisions (
        page TEXT NOT NULL, version INTEGER NOT NULL, action TEXT NOT NULL,
        at TEXT NOT NULL, actor TEXT NOT NULL, published TEXT,
        PRIMARY KEY(page, version)
      );
    `);
  }

  close() { this.db.close(); }

  private row(id: string) {
    return this.db.prepare("SELECT version, published, draft FROM pages WHERE id=?").get(id) as PageRow | undefined;
  }

  published(id: string) {
    const definition = getDefinition(id);
    return valuesFor(definition, this.row(id)?.published);
  }

  page(id: string): CmsPage {
    const definition = getDefinition(id);
    const row = this.row(id);
    const history = this.db.prepare(`
      SELECT version, action, at, actor AS by FROM revisions
      WHERE page=? AND (action='publish' OR version > ? - 50)
      ORDER BY version DESC
    `).all(id, row?.version ?? 0) as CmsEntry[];
    return asCmsPage(definition, row, history);
  }

  all() { return cmsDefinitions.map(({ id }) => this.page(id)); }

  change(id: string, input: unknown, actor: string): CmsPage {
    const definition = getDefinition(id);
    const change = readChange(input);
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const row = this.row(id);
      const previous = change.revision ? this.db.prepare("SELECT published FROM revisions WHERE page=? AND version=? AND action='publish'").get(id, change.revision) : undefined;
      const { version, published, draft } = changePage(definition, row, change, previous?.published as string | undefined);
      this.db.prepare(`INSERT INTO pages(id,version,published,draft) VALUES(?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET version=excluded.version,published=excluded.published,draft=excluded.draft`)
        .run(id, version, published, draft);
      this.db.prepare("INSERT INTO revisions(page,version,action,at,actor,published) VALUES(?,?,?,?,?,?)")
        .run(id, version, change.action, new Date().toISOString(), actor, change.action === "publish" ? published : null);
      const result = this.page(id);
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
}
