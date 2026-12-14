import postgres from "postgres";
import { CrmError } from "./crm/errors";

type KiryusConnection = { sql: postgres.Sql; schema?: Promise<void> };
const runtime = globalThis as typeof globalThis & { __kiryusConnection?: KiryusConnection };

export function isPostgresConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/** Only Kiryus tables are in this connection's search path, even when the server is shared. */
export function getKiryusSql(): postgres.Sql {
  if (runtime.__kiryusConnection) return runtime.__kiryusConnection.sql;
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new CrmError(503, "Falta configurar el almacenamiento de Kiryus.");
  const host = new URL(url).hostname;
  const sql = postgres(url, {
    max: 4, idle_timeout: 20, connect_timeout: 8, prepare: false,
    ssl: ["localhost", "127.0.0.1", "[::1]"].includes(host) ? false : "require",
    connection: { application_name: "kiryus", search_path: "kiryus", statement_timeout: 15000 },
    onnotice: () => {},
  });
  runtime.__kiryusConnection = { sql };
  return sql;
}

export async function ensureKiryusSchema() {
  const sql = getKiryusSql();
  const connection = runtime.__kiryusConnection!;
  if (!connection.schema) {
    connection.schema = sql.begin(async tx => {
      await tx`SELECT pg_advisory_xact_lock(hashtext('kiryus:schema'))`;
      const [row] = await tx`SELECT to_regnamespace('kiryus') IS NOT NULL AS available`;
      if (!row.available) await tx`CREATE SCHEMA kiryus`;
      const [schema] = await tx`SELECT current_schema() AS name`;
      if (schema.name !== "kiryus") throw new CrmError(503, "El esquema de Kiryus no está disponible.");
    }).catch(error => {
      connection.schema = undefined;
      throw error;
    });
  }
  await connection.schema;
}
