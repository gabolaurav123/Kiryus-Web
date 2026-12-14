import { randomBytes, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { fingerprint, hashPassword, verifyPassword } from "./credentials";
import { CrmError } from "./errors";
import type { CrmSession, TeamRole, TeamUser } from "./types";

export const SESSION_SECONDS = 8 * 60 * 60;
export const SESSION_COOKIE = "kiryus_admin_session";
export const OWNER_ID = "owner";
export const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{43}$/;

export type UserRow = {
  id: string; name: string; email: string; role: TeamRole; active: number;
  password_hash: string; created_at: string; updated_at: string;
};

export function publicUser(row: UserRow): TeamUser {
  return {
    id: row.id, name: row.name, email: row.email, role: row.role,
    active: Boolean(row.active), bootstrap: row.id === OWNER_ID,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

function dataObject(raw: unknown, allowed: string[]) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new CrmError(400, "Revisa los datos de la cuenta.");
  }
  const keys = Object.keys(raw);
  if (!keys.length || keys.some((key) => !allowed.includes(key))) {
    throw new CrmError(400, "La solicitud contiene campos incorrectos.");
  }
  return raw as Record<string, unknown>;
}

function validName(value: unknown) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 100) {
    throw new CrmError(400, "El nombre debe tener entre 1 y 100 caracteres.");
  }
  return value.trim();
}

function validEmail(value: unknown) {
  if (typeof value !== "string" || value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
    throw new CrmError(400, "Introduce un correo válido.");
  }
  return value.trim().toLowerCase();
}

function validRole(value: unknown) {
  if (value !== "admin" && value !== "editor" && value !== "sales") throw new CrmError(400, "Elige un rol válido.");
  return value;
}

function passwordHash(value: unknown) {
  if (typeof value !== "string" || value.length < 14 || value.length > 256) {
    throw new CrmError(400, "La contraseña debe tener entre 14 y 256 caracteres.");
  }
  return hashPassword(value);
}

export function version(row: UserRow) {
  // Preserve existing owner sessions across this migration, including their original expiry.
  if (row.id === OWNER_ID) return fingerprint(`${row.email}:${row.password_hash}`);
  return fingerprint(`${row.id}:${row.email}:${row.role}:${row.password_hash}`);
}

export function newUser(raw: unknown): UserRow {
  const data = dataObject(raw, ["name", "email", "role", "password"]);
  const now = new Date().toISOString();
  return {
    id: randomUUID(), name: validName(data.name), email: validEmail(data.email), role: validRole(data.role),
    active: 1, password_hash: passwordHash(data.password), created_at: now, updated_at: now,
  };
}

export function changeUser(existing: UserRow, raw: unknown, actorId: string) {
  if (existing.id === OWNER_ID) throw new CrmError(403, "La cuenta principal se configura en el alojamiento.");
  const data = dataObject(raw, ["name", "email", "role", "password", "active"]);
  const name = data.name === undefined ? existing.name : validName(data.name);
  const email = data.email === undefined ? existing.email : validEmail(data.email);
  const role = data.role === undefined ? existing.role : validRole(data.role);
  const active = data.active === undefined ? Boolean(existing.active) : data.active;
  if (typeof active !== "boolean") throw new CrmError(400, "El estado de la cuenta es incorrecto.");
  if (existing.id === actorId && (!active || role !== existing.role)) {
    throw new CrmError(409, "Otra persona administradora debe cambiar tu rol o desactivar tu cuenta.");
  }
  const hash = data.password === undefined ? existing.password_hash : passwordHash(data.password);
  const row = { ...existing, name, email, role, active: Number(active), password_hash: hash, updated_at: new Date().toISOString() };
  return { row, revoke: version(row) !== version(existing) || row.active !== existing.active };
}

export function authenticatedSession(row: UserRow, expires: number): CrmSession {
  return { userId: row.id, name: row.name, email: row.email, role: row.role, expiresAt: new Date(expires).toISOString() };
}

export class TeamAccounts {
  constructor(private readonly db: DatabaseSync) {
    const createUsers = `CREATE TABLE IF NOT EXISTS team_users (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL CHECK(role IN ('admin','editor','sales')),
        active INTEGER NOT NULL CHECK(active IN (0,1)),
        password_hash TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      ) STRICT;`;
    db.exec(createUsers);
    this.transaction(() => {
      const table = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='team_users'").get();
      if (String(table?.sql).includes("'sales'")) return;
      db.exec(`ALTER TABLE team_users RENAME TO previous_team_users;
        ${createUsers}
        INSERT INTO team_users SELECT * FROM previous_team_users;
        DROP TABLE previous_team_users;`);
    });
  }

  private transaction<T>(action: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = action();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  private emailAvailable(email: string, except: string) {
    if (this.db.prepare("SELECT 1 FROM team_users WHERE email=? AND id<>?").get(email, except)) {
      throw new CrmError(409, "Ya hay una cuenta con ese correo.");
    }
  }

  syncOwner(email: string, hash: string) {
    this.transaction(() => {
      const existing = this.db.prepare("SELECT * FROM team_users WHERE id=?").get(OWNER_ID) as UserRow | undefined;
      if (existing?.email === email && existing.password_hash === hash) return;
      this.emailAvailable(email, OWNER_ID);
      const now = new Date().toISOString();
      if (!existing) {
        this.db.prepare("INSERT INTO team_users VALUES (?, ?, ?, 'admin', 1, ?, ?, ?)").run(OWNER_ID, "Administración principal", email, hash, now, now);
      } else {
        this.db.prepare("DELETE FROM sessions WHERE email=?").run(existing.email);
        this.db.prepare("UPDATE team_users SET email=?,password_hash=?,updated_at=? WHERE id=?").run(email, hash, now, OWNER_ID);
      }
    });
  }

  list(): TeamUser[] {
    const rows = this.db.prepare("SELECT * FROM team_users ORDER BY (id='owner') DESC, name COLLATE NOCASE, id").all() as UserRow[];
    return rows.map(publicUser);
  }

  create(raw: unknown): TeamUser {
    const row = newUser(raw);
    return this.transaction(() => {
      this.emailAvailable(row.email, "");
      this.db.prepare("INSERT INTO team_users VALUES (?, ?, ?, ?, 1, ?, ?, ?)").run(row.id, row.name, row.email, row.role, row.password_hash, row.created_at, row.updated_at);
      return publicUser(row);
    });
  }

  update(id: string, raw: unknown, actorId: string): TeamUser {
    return this.transaction(() => {
      const existing = this.db.prepare("SELECT * FROM team_users WHERE id=?").get(id) as UserRow | undefined;
      if (!existing) throw new CrmError(404, "La cuenta no existe.");
      const { row, revoke } = changeUser(existing, raw, actorId);
      this.emailAvailable(row.email, id);
      this.db.prepare("UPDATE team_users SET name=?,email=?,role=?,active=?,password_hash=?,updated_at=? WHERE id=?").run(row.name, row.email, row.role, row.active, row.password_hash, row.updated_at, id);
      if (revoke) {
        this.db.prepare("DELETE FROM sessions WHERE email=?").run(existing.email);
      }
      return publicUser(row);
    });
  }

  login(email: string, password: string, dummyHash: string, now = Date.now()) {
    return this.transaction(() => {
      const row = this.db.prepare("SELECT * FROM team_users WHERE email=?").get(email.trim().toLowerCase()) as UserRow | undefined;
      const valid = verifyPassword(password, row?.password_hash ?? dummyHash);
      if (!row?.active || !valid) throw new CrmError(401, "Correo o contraseña incorrectos.");
      const expires = now + SESSION_SECONDS * 1000;
      const token = randomBytes(32).toString("base64url");
      this.db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
      this.db.prepare("INSERT INTO sessions (token_hash,email,credential_version,expires_at) VALUES (?,?,?,?)")
        .run(fingerprint(token), row.email, version(row), expires);
      return { token, session: authenticatedSession(row, expires) };
    });
  }

  session(token?: string, now = Date.now()): CrmSession | null {
    if (!token || !TOKEN_PATTERN.test(token)) return null;
    const row = this.db.prepare(`
      SELECT u.*,s.credential_version,s.expires_at FROM sessions s JOIN team_users u ON u.email=s.email
      WHERE s.token_hash=? AND s.expires_at>? AND u.active=1
    `).get(fingerprint(token), now) as (UserRow & { credential_version: string; expires_at: number }) | undefined;
    if (!row || row.credential_version !== version(row)) return null;
    return authenticatedSession(row, row.expires_at);
  }

  logout(token?: string) {
    if (token && TOKEN_PATTERN.test(token)) this.db.prepare("DELETE FROM sessions WHERE token_hash=?").run(fingerprint(token));
  }
}
