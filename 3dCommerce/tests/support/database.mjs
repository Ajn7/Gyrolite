import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

/**
 * A disposable PostgreSQL with Supabase-like auth stubs and every migration
 * applied. auth.users mirrors the real columns the migrations rely on,
 * including phone sign-in.
 */
export async function freshDatabase() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
 create schema auth;
 create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz,
   phone text, phone_confirmed_at timestamptz);
 create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz default now());
 create function auth.jwt() returns jsonb language sql stable as $$ select current_setting('request.jwt.claims',true)::jsonb $$;
 create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
 grant usage on schema auth to authenticated;`);
  const dir = new URL("../../supabase/migrations/", import.meta.url);
  for (const name of (await readdir(dir)).sort())
    await db.exec(await readFile(new URL(name, dir), "utf8"));
  await db.exec(
    await readFile(new URL("../../supabase/seed.sql", import.meta.url), "utf8"),
  );

  /** Run the following statements as `id` (or as an anonymous visitor when null). */
  const actAs = async (id) => {
    await db.exec("reset role");
    await db.exec(id ? "set role authenticated" : "set role anon");
    await db.query("select set_config('request.jwt.claims',$1,false)", [
      JSON.stringify(id ? { sub: id, aal: "aal1" } : { role: "anon" }),
    ]);
  };
  const asSuperuser = () => db.exec("reset role");
  const scalar = async (sql, params = []) =>
    Object.values((await db.query(sql, params)).rows[0])[0];
  return { db, actAs, asSuperuser, scalar };
}
