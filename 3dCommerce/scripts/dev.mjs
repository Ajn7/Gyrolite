import { spawn, execFileSync } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { writeFile, unlink } from "node:fs/promises";

const host = "127.0.0.1";
const apps = [
  { dir: "tshirt-designer", port: 3000 },
  { dir: "gyrolite-admin", port: 3001 },
];

async function portAvailable(port) {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", (error) => {
      if (error.code === "EADDRINUSE") resolve(false);
      else reject(error);
    });
    probe.listen(port, host, () => probe.close(() => resolve(true)));
  });
}

async function servesThisApp(dir, origin) {
  // Only this checkout's Next dev server can serve a fresh file from this build directory.
  const name = "gyrolite-probe-" + randomUUID() + ".txt";
  const token = randomUUID();
  const file = path.join(dir, ".next-dev", "static", name);
  try {
    await writeFile(file, token, { flag: "wx" });
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
  try {
    const response = await fetch(origin + "/_next/static/" + name, {
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });
    return response.ok && (await response.text()) === token;
  } catch {
    return false;
  } finally {
    await unlink(file);
  }
}

const toStart = [];
for (const app of apps) {
  const origin = "http://" + host + ":" + app.port;
  if (await portAvailable(app.port)) toStart.push(app);
  else if (await servesThisApp(app.dir, origin)) {
    console.log("Reusing " + app.dir + " at " + origin);
  } else {
    console.error("Port " + app.port + " is occupied by another service. Free it before starting " + app.dir + ".");
    process.exit(1);
  }
}
const functionsConfigured = existsSync("infra/.env.local");
const workerConfigured = existsSync("workers/artwork/.env.local");
if (functionsConfigured !== workerConfigured) {
  console.error("Backend configuration is incomplete. Run npm run setup:local after starting local Supabase.");
  process.exit(1);
}
const win = process.platform === "win32";
const children = [];
let closing = false;
function stop(code) {
  if (closing) return;
  closing = true;
  for (const child of children) {
    if (!child.pid || child.exitCode !== null) continue;
    try {
      if (win)
        execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
          stdio: "ignore",
        });
      else process.kill(-child.pid, "SIGTERM");
    } catch {}
  }
  process.exit(code);
}
function start(file, args) {
  const child = spawn(file, args, {
    stdio: "inherit",
    detached: !win,
    windowsHide: true,
  });
  children.push(child);
  child.on("error", () => stop(1));
  child.on("exit", (code) => stop(code ?? 1));
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
for (const { dir, port } of toStart)
  start(process.execPath, [
    "node_modules/next/dist/bin/next",
    "dev",
    dir,
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ]);
if (functionsConfigured) {
  start(
    path.resolve("node_modules/supabase/bin/supabase" + (win ? ".exe" : "")),
    ["functions", "serve", "--env-file", "infra/.env.local"],
  );
  start(process.execPath, [
    "--env-file=workers/artwork/.env.local",
    "workers/artwork/run.mjs",
  ]);
} else {
  console.log("Frontend-only mode. For checkout and admin data, start local Supabase and run npm run setup:local. See docs/local-development.md.");
}
