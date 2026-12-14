import type postgres from "postgres";
import { ensureKiryusSchema, getKiryusSql } from "../postgres";
import { cmsDefinitions, getDefinition } from "./schema";
import { asCmsPage, changePage, readChange, valuesFor, type PageRow } from "./store";
import type { CmsEntry } from "./types";

type PageWithId = PageRow & { id: string };
type Revision = CmsEntry & { page: string };

export async function openPostgresCms() {
  await ensureKiryusSchema();
  const sql = getKiryusSql();
  await sql.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(hashtext('kiryus:cms'))`;
    await tx`CREATE TABLE IF NOT EXISTS pages (
      id text PRIMARY KEY, version integer NOT NULL, published text NOT NULL, draft text)`;
    await tx`CREATE TABLE IF NOT EXISTS revisions (
      page text NOT NULL, version integer NOT NULL, action text NOT NULL,
      at text NOT NULL, actor text NOT NULL, published text, PRIMARY KEY(page, version))`;
  });
  return new PostgresCms(sql);
}

class PostgresCms {
  constructor(private readonly sql: postgres.Sql) {}

  async published(id: string) {
    const definition = getDefinition(id);
    const [row] = await this.sql<{ published: string }[]>`SELECT published FROM pages WHERE id=${id}`;
    return valuesFor(definition, row?.published);
  }

  async page(id: string) {
    const definition = getDefinition(id);
    const [row] = await this.sql<PageRow[]>`SELECT version,published,draft FROM pages WHERE id=${id}`;
    return asCmsPage(definition, row, []);
  }

  async all() {
    return this.sql.begin("isolation level repeatable read read only", async tx => {
      const rows = await tx<PageWithId[]>`SELECT id,version,published,draft FROM pages`;
      const history = await tx<Revision[]>`
        SELECT r.page,r.version,r.action,r.at,r.actor AS "by" FROM revisions r JOIN pages p ON r.page=p.id
        WHERE r.action='publish' OR r.version>p.version-50 ORDER BY r.version DESC`;
      return cmsDefinitions.map(page => asCmsPage(page, rows.find(row => row.id === page.id), history.filter(item => item.page === page.id)));
    });
  }

  async change(id: string, input: unknown, actor: string) {
    const definition = getDefinition(id);
    const change = readChange(input);
    return this.sql.begin(async tx => {
      // This lock also protects the first write, when there is no page row to lock.
      await tx`SELECT pg_advisory_xact_lock(hashtext(${"kiryus:page:" + id}))`;
      const [row] = await tx<PageRow[]>`SELECT version,published,draft FROM pages WHERE id=${id} FOR UPDATE`;
      const previous = change.revision ? await tx<{ published: string }[]>`
        SELECT published FROM revisions WHERE page=${id} AND version=${change.revision} AND action='publish'` : [];
      const next = changePage(definition, row, change, previous[0]?.published);
      await tx`INSERT INTO pages (id,version,published,draft) VALUES (${id},${next.version},${next.published},${next.draft})
        ON CONFLICT (id) DO UPDATE SET version=EXCLUDED.version,published=EXCLUDED.published,draft=EXCLUDED.draft`;
      await tx`INSERT INTO revisions (page,version,action,at,actor,published)
        VALUES (${id},${next.version},${change.action},${new Date().toISOString()},${actor},${change.action === "publish" ? next.published : null})`;
      const history = await tx<CmsEntry[]>`SELECT version,action,at,actor AS "by" FROM revisions WHERE page=${id}
        AND (action='publish' OR version>${next.version - 50}) ORDER BY version DESC`;
      return asCmsPage(definition, next, history);
    });
  }
}
