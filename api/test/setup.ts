// Banco de teste zerado a cada execução, depois as migrations do zero (também testa o runner)
export default async function setup() {
  const { sql, migrate } = await import('../src/db.ts');
  await sql`drop schema public cascade`;
  await sql`create schema public`;
  await migrate();
  await migrate(); // idempotente
  await sql.end();
}
