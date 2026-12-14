import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { link, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { fileURLToPath, pathToFileURL } from "node:url";
import { hashPassword, isPasswordHash } from "../src/lib/crm/credentials.ts";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function askForOwner() {
  const { stdin, stdout } = process;
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error("Abrí una terminal interactiva para crear la cuenta principal.");
  }
  let hidden = false;
  const consoleOutput = new Writable({
    write(chunk, encoding, done) {
      if (hidden) done();
      else stdout.write(chunk, encoding, done);
    },
  });
  const prompt = createInterface({ input: stdin, output: consoleOutput, terminal: true, historySize: 0 });
  const controller = new AbortController();
  const signal = controller.signal;
  prompt.on("SIGINT", () => controller.abort());
  prompt.on("close", () => controller.abort());
  try {
    const email = (await prompt.question("Correo de la cuenta principal: ", { signal })).trim().toLowerCase();
    if (email.length > 254 || !emailPattern.test(email)) throw new Error("Ingresá un correo válido.");
    hidden = true;
    stdout.write("Contraseña (14 a 256 caracteres, entrada oculta): ");
    const password = await prompt.question("", { signal });
    stdout.write("\nRepetí la contraseña: ");
    const repeat = await prompt.question("", { signal });
    if (password !== repeat) throw new Error("Las contraseñas no coinciden.");
    return { email, passwordHash: hashPassword(password) };
  } finally {
    prompt.close();
    stdout.write("\n");
  }
}

async function readOwner(path) {
  const contents = await readFile(path, "utf8");
  let owner;
  try { owner = JSON.parse(contents); }
  catch { throw new Error("El archivo de la cuenta local está dañado. Restaurá una copia."); }
  if (!owner || typeof owner.email !== "string" || !emailPattern.test(owner.email) ||
      owner.email.length > 254 || !isPasswordHash(owner.passwordHash)) {
    throw new Error("Revisá el archivo de la cuenta local o restaurá una copia.");
  }
  return owner;
}

export async function localOwner(directory, create = askForOwner) {
  if (!isAbsolute(directory)) throw new Error("La carpeta del panel debe tener una ruta absoluta.");
  const path = join(directory, "cuenta.json");
  try { return await readOwner(path); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  const owner = await create();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const temporary = join(directory, `.cuenta-${randomUUID()}.tmp`);
  await writeFile(temporary, JSON.stringify(owner) + "\n", { flag: "wx", mode: 0o600 });
  try {
    await link(temporary, path);
    return owner;
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    return readOwner(path);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== "--port" || !/^\d{1,5}$/.test(args[1]))) {
    throw new Error("Uso: pnpm admin:local [--port 3006]");
  }
  const port = Number(args[1] || 3006);
  if (port < 1 || port > 65535) throw new Error("Puerto fuera de rango.");
  const directory = process.env.KIRYUS_LOCAL_ADMIN_DIR || join(homedir(), ".kiryus", "panel-local");
  const owner = await localOwner(directory);
  const hostname = "127.0.0.1";
  const origin = `http://${hostname}:${port}`;
  const root = fileURLToPath(new URL("../", import.meta.url));
  console.log(`Abrí ${origin}/admin cuando el servidor esté listo. Ctrl+C para cerrar.`);
  const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", hostname, "--port", String(port)], {
    cwd: root, stdio: "inherit",
    env: {
      ...process.env, NODE_ENV: "development", NEXT_PUBLIC_SITE_URL: origin, SITE_INDEXABLE: "false",
      DATABASE_URL: "", CRM_ADMIN_PASSWORD: "", SESSION_SECRET: "", WHATSAPP_BRIDGE_PORT: "", WHATSAPP_BRIDGE_TOKEN: "",
      CRM_ADMIN_EMAIL: owner.email, CRM_ADMIN_PASSWORD_HASH: owner.passwordHash, CRM_DATA_DIR: directory,
      CRM_LEADS_ENABLED: "false", CRM_TRUST_PROXY_HEADERS: "false",
    },
  });
  child.on("error", (error) => { console.error(error.message); process.exitCode = 1; });
  child.on("exit", (code, signal) => { process.exitCode = code ?? (signal === "SIGINT" ? 0 : 1); });
  for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => child.kill(signal));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.name === "AbortError" ? "Configuración cancelada." : error.message);
    process.exitCode = 1;
  });
}
