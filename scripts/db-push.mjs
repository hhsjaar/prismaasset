// Terapkan migrasi SQL ke Supabase: SUPABASE_DB_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres" npm run db:push
// (Connection string: Supabase Dashboard → Connect → Session pooler / Direct connection)
import pg from "pg";
import fs from "node:fs";
import path from "node:path";

const url = process.env.SUPABASE_DB_URL;
if (!url) { console.error("Set SUPABASE_DB_URL terlebih dahulu."); process.exit(1); }
const dir = path.resolve("supabase/migrations");
const c = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await c.connect();
await c.query(`create table if not exists public._prisma_migrasi (nama text primary key, waktu timestamptz default now())`);
const { rows } = await c.query(`select nama from public._prisma_migrasi`);
const sudah = new Set(rows.map((r) => r.nama));
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  if (sudah.has(f)) { console.log(`• ${f} (sudah)`); continue; }
  const t = Date.now();
  try {
    await c.query("begin");
    await c.query(fs.readFileSync(path.join(dir, f), "utf8"));
    await c.query(`insert into public._prisma_migrasi(nama) values ($1)`, [f]);
    await c.query("commit");
    console.log(`✓ ${f} (${Date.now() - t} ms)`);
  } catch (e) {
    await c.query("rollback");
    console.error(`✗ ${f}: ${e.message}`);
    process.exit(1);
  }
}
await c.query(`revoke all on public._prisma_migrasi from anon, authenticated`);
await c.query(`alter table public._prisma_migrasi enable row level security`);
await c.query(`notify pgrst, 'reload schema'`);
await c.end();
console.log("Selesai.");
