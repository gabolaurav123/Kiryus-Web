import { createHmac, randomBytes, randomUUID } from "node:crypto";
import type postgres from "postgres";
import { initDirectory, fromMessage, ingest, sourceKey } from "../inbox/intake.mjs";
import { ensureKiryusSchema, getKiryusSql } from "../postgres";
import { leadUpdate, leadsCsv, makeFilter, readLead, type LeadRow } from "./core";
import { fingerprint, verifyPassword } from "./credentials";
import { CrmError } from "./errors";
import {
  authenticatedSession, changeUser, newUser, OWNER_ID, publicUser, SESSION_SECONDS,
  TOKEN_PATTERN, version, type UserRow,
} from "./team";
import type { CrmSession, LeadFilters, LeadList, LeadStatus, LeadSubmission } from "./types";

function accountFailure(error: unknown): never {
  if (error && typeof error === "object" && "code" in error && error.code === "23505") {
    throw new CrmError(409, "Ya hay una cuenta con ese correo.");
  }
  throw error;
}

class PostgresTeam {
  constructor(private readonly sql: postgres.Sql) {}

  async list() {
    const users = await this.sql<UserRow[]>`SELECT * FROM team_users ORDER BY (id='owner') DESC, lower(name), id`;
    return users.map(publicUser);
  }

  async create(raw: unknown) {
    const user = newUser(raw);
    try {
      await this.sql`INSERT INTO team_users ${this.sql(user)}`;
      return publicUser(user);
    } catch (error) { accountFailure(error); }
  }

  async update(id: string, raw: unknown, actorId: string) {
    try {
      return await this.sql.begin(async tx => {
        const [existing] = await tx<UserRow[]>`SELECT * FROM team_users WHERE id=${id} FOR UPDATE`;
        if (!existing) throw new CrmError(404, "La cuenta no existe.");
        const { row, revoke } = changeUser(existing, raw, actorId);
        await tx`UPDATE team_users SET ${tx(row, "name", "email", "role", "active", "password_hash", "updated_at")} WHERE id=${id}`;
        if (revoke) await tx`DELETE FROM sessions WHERE email=${existing.email}`;
        return publicUser(row);
      });
    } catch (error) { accountFailure(error); }
  }

  async login(email: string, password: string, dummyHash: string, now = Date.now()) {
    return this.sql.begin(async tx => {
      const [user] = await tx<UserRow[]>`SELECT * FROM team_users WHERE email=${email.trim().toLowerCase()} FOR SHARE`;
      const valid = verifyPassword(password, user?.password_hash ?? dummyHash);
      if (!user?.active || !valid) throw new CrmError(401, "Correo o contraseña incorrectos.");
      const expires = now + SESSION_SECONDS * 1000;
      const token = randomBytes(32).toString("base64url");
      await tx`DELETE FROM sessions WHERE expires_at <= ${now}`;
      await tx`INSERT INTO sessions (token_hash,email,credential_version,expires_at)
        VALUES (${fingerprint(token)}, ${user.email}, ${version(user)}, ${expires})`;
      return { token, session: authenticatedSession(user, expires) };
    });
  }

  async session(token?: string, now = Date.now()): Promise<CrmSession | null> {
    if (!token || !TOKEN_PATTERN.test(token)) return null;
    const [user] = await this.sql<(UserRow & { credential_version: string; expires_at: string })[]>`
      SELECT u.*, s.credential_version, s.expires_at FROM sessions s JOIN team_users u ON u.email=s.email
      WHERE s.token_hash=${fingerprint(token)} AND s.expires_at>${now} AND u.active=1`;
    if (!user || user.credential_version !== version(user)) return null;
    return authenticatedSession(user, Number(user.expires_at));
  }

  async logout(token?: string) {
    if (token && TOKEN_PATTERN.test(token)) await this.sql`DELETE FROM sessions WHERE token_hash=${fingerprint(token)}`;
  }
}

export async function openPostgresCrm(email: string, passwordHash: string) {
  await ensureKiryusSchema();
  const sql = getKiryusSql();
  const salt = await sql.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(hashtext('kiryus:crm'))`;
    await tx`CREATE TABLE IF NOT EXISTS team_users (
      id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE,
      role text NOT NULL CHECK(role IN ('admin','editor','sales')), active integer NOT NULL CHECK(active IN (0,1)),
      password_hash text NOT NULL, created_at text NOT NULL, updated_at text NOT NULL)`;
    await tx`CREATE TABLE IF NOT EXISTS sessions (
      token_hash text PRIMARY KEY, email text NOT NULL, credential_version text NOT NULL, expires_at bigint NOT NULL)`;
    await tx`CREATE TABLE IF NOT EXISTS rate_limits (bucket text PRIMARY KEY, count integer NOT NULL, expires_at bigint NOT NULL)`;
    await tx`CREATE TABLE IF NOT EXISTS crm_metadata (key text PRIMARY KEY, value text NOT NULL)`;
    await tx`CREATE TABLE IF NOT EXISTS leads (
      id text PRIMARY KEY, created_at text NOT NULL, updated_at text NOT NULL, consent_at text NOT NULL,
      status text NOT NULL DEFAULT 'nuevo' CHECK(status IN ('nuevo','contactado','en_conversacion','cerrado')),
      notes text NOT NULL DEFAULT '', fields text NOT NULL, search_text text NOT NULL,
      village text NOT NULL, interest text NOT NULL, idempotency_key text UNIQUE NOT NULL, payload_hash text NOT NULL)`;
    await tx`CREATE INDEX IF NOT EXISTS leads_created ON leads(created_at DESC)`;
    await tx`CREATE INDEX IF NOT EXISTS leads_status ON leads(status)`;
    await tx`INSERT INTO crm_metadata (key,value) VALUES ('rate_salt',${randomBytes(32).toString("hex")}) ON CONFLICT DO NOTHING`;
    const [meta] = await tx<{ value: string }[]>`SELECT value FROM crm_metadata WHERE key='rate_salt'`;
    const [owner] = await tx<UserRow[]>`SELECT * FROM team_users WHERE id=${OWNER_ID} FOR UPDATE`;
    const now = new Date().toISOString();
    if (!owner) {
      await tx`INSERT INTO team_users (id,name,email,role,active,password_hash,created_at,updated_at)
        VALUES (${OWNER_ID},'Administración principal',${email},'admin',1,${passwordHash},${now},${now})`;
    } else if (owner.email !== email || owner.password_hash !== passwordHash) {
      await tx`DELETE FROM sessions WHERE email=${owner.email}`;
      await tx`UPDATE team_users SET email=${email},password_hash=${passwordHash},updated_at=${now} WHERE id=${OWNER_ID}`;
    }
    return meta.value;
  });
  return new PostgresCrmStore(sql, salt);
}

function leadFilter(filters: LeadFilters) {
  // makeFilter constructs all conditions from fixed fragments. User values are bound separately.
  const { sql, values } = makeFilter(filters);
  let index = 0;
  return { where: sql.replaceAll("?", () => "$" + ++index), values };
}

function submissionFields({ idempotencyKey, consent, website, ...fields }: LeadSubmission) {
  void consent;
  void website;
  const payload = JSON.stringify(fields);
  return { idempotencyKey, payload, payloadHash: fingerprint(payload), fields };
}

class PostgresCrmStore {
  readonly team: PostgresTeam;
  constructor(private readonly sql: postgres.Sql, private readonly salt: string) {
    this.team = new PostgresTeam(sql);
  }

  async consumeLimits(limits: { key: string; maximum: number; windowSeconds: number }[], now = Date.now()) {
    await this.sql.begin(async tx => {
      await tx`DELETE FROM rate_limits WHERE expires_at <= ${now}`;
      for (const limit of limits) {
        const bucket = createHmac("sha256", this.salt).update(limit.key).digest("hex");
        const [updated] = await tx`INSERT INTO rate_limits (bucket, count, expires_at)
          VALUES (${bucket}, 1, ${now + limit.windowSeconds * 1000})
          ON CONFLICT (bucket) DO UPDATE SET count=rate_limits.count+1
          WHERE rate_limits.count < ${limit.maximum} RETURNING count`;
        if (!updated) throw new CrmError(429, "Hay demasiados intentos. Espera y vuelve a intentarlo.");
      }
    });
  }

  async getLeadReplay(submission: LeadSubmission) {
    const { idempotencyKey, payloadHash } = submissionFields(submission);
    const [existing] = await this.sql`SELECT id, created_at, payload_hash FROM leads WHERE idempotency_key=${idempotencyKey}`;
    if (!existing) return null;
    if (existing.payload_hash !== payloadHash) throw new CrmError(409, "La consulta cambió. Vuelve a prepararla para enviarla.");
    return { id: existing.id as string, createdAt: existing.created_at as string, replayed: true };
  }

  async createLead(submission: LeadSubmission, now = new Date()) {
    const { idempotencyKey, fields, payload, payloadHash } = submissionFields(submission);
    const id = randomUUID();
    const timestamp = now.toISOString();
    const searchText = [fields.firstName, fields.lastName, fields.email, fields.phone, fields.message].join(" ").toLowerCase();
    const [result] = await this.sql`INSERT INTO leads
      (id,created_at,updated_at,consent_at,fields,search_text,village,interest,idempotency_key,payload_hash)
      VALUES (${id},${timestamp},${timestamp},${timestamp},${payload},${searchText},${fields.village},${fields.interest},${idempotencyKey},${payloadHash})
      ON CONFLICT (idempotency_key) DO NOTHING RETURNING id`;
    if (result) {
      await ingest(this.sql, {channel:"Web",record:id,data:{...fields,country:fromMessage(fields.message).country,name:[fields.firstName,fields.lastName].join(" "),notes:[fields.interest,fields.village].filter(Boolean).join(" · ")}})
        .catch(()=>console.warn("contact_sync_pending"));
      return { id, createdAt: timestamp, replayed: false };
    }
    const replay = await this.getLeadReplay(submission);
    if (!replay) throw new CrmError(409, "Vuelve a preparar tu consulta.");
    return replay;
  }

  async getLead(id: string) {
    const [row] = await this.sql<LeadRow[]>`SELECT * FROM leads WHERE id=${id}`;
    return row ? readLead(row) : null;
  }

  async listLeads(filters: LeadFilters = {}): Promise<LeadList> {
    const { where, values } = leadFilter(filters);
    const page = filters.page ?? 1;
    if (!Number.isInteger(page) || page < 1 || page > 1_000_000) throw new CrmError(400, "Página inválida.");
    const pageSize = 25;
    return this.sql.begin("isolation level repeatable read read only", async tx => {
      const rows = await tx.unsafe<LeadRow[]>(
        `SELECT * FROM leads${where} ORDER BY created_at DESC, id DESC LIMIT 25 OFFSET $${values.length + 1}`,
        [...values, (page - 1) * pageSize],
      );
      const [total] = await tx.unsafe<{ count: number }[]>(`SELECT count(*)::int AS count FROM leads${where}`, values);
      const counts = await tx<{ status: LeadStatus; count: number }[]>`SELECT status,count(*)::int AS count FROM leads GROUP BY status`;
      const stats = { total: 0, nuevo: 0, contactado: 0, en_conversacion: 0, cerrado: 0 };
      for (const row of counts) {
        stats[row.status] = row.count;
        stats.total += row.count;
      }
      return { leads: rows.map(readLead), total: total.count, page, pageSize, stats };
    });
  }

  async updateLead(id: string, patch: unknown, now = new Date()) {
    const values = leadUpdate(patch);
    const [row] = await this.sql<LeadRow[]>`UPDATE leads SET status=COALESCE(${values.status ?? null},status),
      notes=COALESCE(${values.notes ?? null},notes), updated_at=${now.toISOString()} WHERE id=${id} RETURNING *`;
    if (!row) throw new CrmError(404, "La consulta ya no existe.");
    return readLead(row);
  }

  async deleteLead(id: string) {
    await initDirectory(this.sql);
    const result = await this.sql.begin(async tx => {
      await tx`SELECT pg_advisory_xact_lock(hashtext(current_schema() || ':people'))`;
      const key=sourceKey("Web",id);
      const [link]=await tx`SELECT person FROM crm_links WHERE key=${key}`;
      if(link?.person) await tx`DELETE FROM crm_directory WHERE id=${link.person} AND channels='Web'
        AND NOT EXISTS(SELECT 1 FROM crm_links WHERE person=${link.person} AND key<>${key})`;
      await tx`INSERT INTO crm_links(key,kind) VALUES(${key},'record') ON CONFLICT(key) DO UPDATE SET person=NULL`;
      return tx`DELETE FROM leads WHERE id=${id}`;
    });
    if (!result.count) throw new CrmError(404, "La consulta ya no existe.");
  }

  async exportCsv(filters: LeadFilters = {}) {
    const { where, values } = leadFilter(filters);
    const rows = await this.sql.unsafe<LeadRow[]>(`SELECT * FROM leads${where} ORDER BY created_at DESC, id DESC LIMIT 10001`, values);
    return leadsCsv(rows);
  }
}
