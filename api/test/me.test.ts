import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.ts';
import { sql } from '../src/db.ts';

// Token falso "uid|telefone"; "bad" simula token inválido/expirado
const app = buildApp({
  logger: false,
  verifyToken: async (token) => {
    if (token === 'bad') throw new Error('invalid');
    const [uid = '', phone_number] = token.split('|');
    return { uid, phone_number };
  },
});

const get = (token?: string) =>
  app.inject({
    method: 'GET',
    url: '/api/me',
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });

beforeEach(() => sql`truncate users`);
afterAll(async () => {
  await app.close();
  await sql.end();
});

describe('/api/me', () => {
  it('exige token válido com telefone', async () => {
    expect((await get()).statusCode).toBe(401);
    expect((await get('bad')).statusCode).toBe(401);
    expect((await get('uid-sem-telefone')).statusCode).toBe(401);
  });

  it('cria o usuário no primeiro acesso e reaproveita nos seguintes', async () => {
    const first = await get('u1|+5565999990001');
    expect(first.statusCode).toBe(200);
    expect(first.json()).toMatchObject({ name: '', phone: '+5565999990001', role: 'customer' });

    const again = await get('u1|+5565999990001');
    expect(again.json().id).toBe(first.json().id);
    expect((await sql`select count(*)::int as n from users`)[0]?.n).toBe(1);
  });

  it('atualiza o nome e valida', async () => {
    const patch = (name: unknown) =>
      app.inject({
        method: 'PATCH',
        url: '/api/me',
        headers: { authorization: 'Bearer u2|+5565999990002' },
        payload: { name },
      });
    expect((await patch(' ')).statusCode).toBe(400);
    const ok = await patch('  Maria  ');
    expect(ok.statusCode).toBe(200);
    expect(ok.json().name).toBe('Maria');
  });

  it('health responde com o banco no ar', async () => {
    expect((await app.inject({ url: '/api/health' })).json()).toEqual({ ok: true });
  });
});
