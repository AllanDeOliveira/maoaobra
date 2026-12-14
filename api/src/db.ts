import { readdir, readFile } from 'node:fs/promises';
import postgres from 'postgres';
import { env } from './env.ts';

export const sql = postgres(env.DATABASE_URL, { onnotice: () => {} });

const dir = new URL('../migrations/', import.meta.url);

// ponytail: migrations rodam no boot, numa transação com advisory lock (instâncias concorrentes
// esperam a primeira). Trocar por um Cloud Run Job se alguma migration ficar lenta.
export async function migrate() {
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(7243)`;
    await tx`create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )`;
    const applied = new Set((await tx`select name from schema_migrations`).map((r) => r.name));
    const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
    for (const file of files) {
      if (applied.has(file)) continue;
      await tx.unsafe(await readFile(new URL(file, dir), 'utf8')).simple();
      await tx`insert into schema_migrations (name) values (${file})`;
    }
  });
}
