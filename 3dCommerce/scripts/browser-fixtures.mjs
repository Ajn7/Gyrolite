import { randomBytes, randomUUID, createHmac } from "node:crypto";
import { execFileSync } from "node:child_process";
import { access, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";
const exe = path.resolve(
  "node_modules/supabase/bin/supabase" +
    (process.platform === "win32" ? ".exe" : ""),
);
const config = JSON.parse(
  execFileSync(exe, ["status", "-o", "json"], { encoding: "utf8" }),
);
for (const key of ["API_URL", "DB_URL"]) {
  if (!["127.0.0.1", "localhost"].includes(new URL(config[key]).hostname))
    throw Error("Disposable loopback stack required");
}
const file = "infra/.env.browser.local";
try {
  await access(file);
  console.log("Existing fixture settings retained.");
  process.exit(0);
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
const db = new pg.Client({ connectionString: config.DB_URL });
await db.connect();
try {
  if ((await db.query("select 1 from private.administrator")).rowCount)
    throw Error(
      "An administrator already exists. Supply that test account via environment or use an empty disposable stack.",
    );
  const service = createClient(config.API_URL, config.SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const output = { GYROLITE_STACK_TEST: "1" };
  for (const role of ["CUSTOMER", "ADMIN"]) {
    const email = role.toLowerCase() + "-" + randomUUID() + "@example.test",
      password = randomBytes(24).toString("base64url");
    const { data, error } = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) throw error;
    output["TEST_" + role + "_EMAIL"] = email;
    output["TEST_" + role + "_PASSWORD"] = password;
    if (role === "ADMIN") {
      const client = createClient(config.API_URL, config.ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const session = await client.auth.signInWithPassword({ email, password });
      if (session.error) throw session.error;
      const factor = await client.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Local browser suite",
      });
      if (factor.error) throw factor.error;
      const secret = factor.data.totp.secret;
      const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
      const bits = [...secret.toUpperCase().replace(/=/g, "")]
        .map((c) => alphabet.indexOf(c).toString(2).padStart(5, "0"))
        .join("");
      const key = Buffer.from(bits.match(/.{8}/g).map((x) => parseInt(x, 2)));
      const count = Buffer.alloc(8);
      count.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
      const mac = createHmac("sha1", key).update(count).digest();
      const code = String(
        (mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1000000,
      ).padStart(6, "0");
      const verified = await client.auth.mfa.challengeAndVerify({
        factorId: factor.data.id,
        code,
      });
      if (verified.error) throw verified.error;
      output.TEST_ADMIN_TOTP = secret;
      await db.query("insert into private.administrator(user_id) values($1)", [
        data.user.id,
      ]);
      await client.auth.signOut();
    }
  }
  await writeFile(
    file,
    Object.entries(output)
      .map(([k, v]) => k + "=" + v)
      .join("\n") + "\n",
    { flag: "wx", mode: 0o600 },
  );
  console.log(
    "Created disposable test identities. Run npm run test:stack with both apps, functions and worker running.",
  );
} finally {
  await db.end();
}
