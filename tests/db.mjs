// A throwaway Postgres in memory with the real migrations and catalogue, plus the few Supabase parts they rely on.
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import fs from 'node:fs';
const root = new URL('../supabase/', import.meta.url);
export async function makeDb() {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage;
    grant usage on schema auth, public, storage to anon, authenticated;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, meta jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    grant execute on function auth.uid() to anon, authenticated;
    create table storage.buckets (id text primary key, name text, public boolean);
    create table storage.objects (id uuid, bucket_id text); alter table storage.objects enable row level security;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;`);
  for (const f of fs.readdirSync(new URL('migrations/', root)).sort()) await db.exec(fs.readFileSync(new URL('migrations/' + f, root), 'utf8'));
  await db.exec(fs.readFileSync(new URL('seed.sql', root), 'utf8'));
  const newUser = async (email, meta = {}) => (await db.query('insert into auth.users (email, meta) values ($1, $2) returning id, email', [email, meta])).rows[0];
  // Runs a query the way the public API does: as a visitor or as a signed-in user, with row security on.
  const as = (uid, sql, args = []) => db.transaction(async (tx) => {
    await tx.query("select set_config('app.uid', $1, true)", [uid ?? '']);
    await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
    return (await tx.query(sql, args)).rows;
  });
  return { db, newUser, as };
}
