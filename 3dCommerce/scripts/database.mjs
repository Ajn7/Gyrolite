import { readFile } from "node:fs/promises";
import pg from "pg";
const url = new URL(process.env.DATABASE_URL);
if (!["localhost", "127.0.0.1"].includes(url.hostname) || url.port !== "54322")
  throw Error("Expected the local Supabase database on port 54322.");
const db = new pg.Client({ connectionString: url.href });
await db.connect();
try {
  if (process.argv.includes("--seed"))
    await db.query(await readFile("supabase/seed.sql", "utf8"));
  else {
    const id = process.env.GYROLITE_ADMIN_ID;
    if (!id)
      throw Error(
        "Set GYROLITE_ADMIN_ID to the verified local Auth user UUID.",
      );
    const result = await db.query(
      "insert into private.administrator(user_id) select id from auth.users where id=$1 and email_confirmed_at is not null on conflict do nothing returning singleton",
      [id],
    );
    if (
      !result.rowCount &&
      !(
        await db.query(
          "select 1 from private.administrator where user_id=$1 and enabled",
          [id],
        )
      ).rowCount
    )
      throw Error(
        "Check the verified identity and existing singleton administrator.",
      );
    console.log(
      "Local administrator registered. Enroll an authenticator at port 3001.",
    );
  }
} finally {
  await db.end();
}
