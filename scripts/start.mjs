import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";

const port = process.env.PORT || "3000";
const env = { ...process.env, WHATSAPP_BRIDGE_TOKEN: "", WHATSAPP_BRIDGE_PORT: "" };
let bridge;
if (process.env.DATABASE_URL && process.env.SESSION_SECRET?.trim().length >= 32) {
  try {
    const { startWhatsAppBridge } = await import("./whatsapp-bridge.mjs");
    const token = randomBytes(32).toString("hex");
    bridge = await startWhatsAppBridge({ token });
    env.WHATSAPP_BRIDGE_TOKEN = token;
    env.WHATSAPP_BRIDGE_PORT = String(bridge.port);
  } catch {
    console.error("Kiryus no pudo iniciar la vinculación con WhatsApp.");
  }
}
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "start",
    "--hostname",
    "0.0.0.0",
    "--port",
    port,
  ],
  { stdio: "inherit", env },
);
child.on("exit", async (code) => {
  await bridge?.close().catch(() => undefined);
  process.exit(code ?? 1);
});
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => child.kill(signal));
