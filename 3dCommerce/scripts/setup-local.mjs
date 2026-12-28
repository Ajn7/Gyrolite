import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFile, readFile } from "node:fs/promises";
import path from "node:path";
const cli = path.resolve(
  "node_modules/supabase/bin/supabase" +
    (process.platform === "win32" ? ".exe" : ""),
);
const config = JSON.parse(
  execFileSync(cli, ["status", "-o", "json"], { encoding: "utf8" }),
);
for (const key of ["API_URL", "DB_URL", "ANON_KEY"])
  if (!config[key]) throw Error("Local Supabase status is incomplete.");
for (const url of [config.API_URL, config.DB_URL])
  if (!["localhost", "127.0.0.1"].includes(new URL(url).hostname))
    throw Error("Expected a loopback development service");
async function create(path, value) {
  try {
    await writeFile(path, value, { flag: "wx", mode: 0o600 });
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
    console.log("Keeping existing " + path);
  }
}
const app =
  "NEXT_PUBLIC_SUPABASE_URL=" +
  config.API_URL +
  "\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=" +
  config.ANON_KEY +
  "\n";
for (const dir of ["tshirt-designer", "gyrolite-admin"])
  await create(dir + "/.env.local", app);
const storage =
  "WASABI_ENDPOINT=http://127.0.0.1:9000\nWASABI_REGION=us-east-1\nWASABI_BUCKET=gyrolite-local\nWASABI_ACCESS_KEY_ID=gyrolite-local\nWASABI_SECRET_ACCESS_KEY=" +
  randomBytes(32).toString("hex") +
  "\nGYROLITE_LOCAL_FIXTURES=true\n";
await create("infra/.env.local", storage);
const local = await readFile("infra/.env.local", "utf8");
await create(
  "workers/artwork/.env.local",
  local +
    "DATABASE_URL=" +
    config.DB_URL +
    "\n" +
    (process.platform === "win32" ? "PLAYWRIGHT_CHANNEL=msedge\n" : ""),
);
console.log("Local app, object storage and worker settings are ready.");
