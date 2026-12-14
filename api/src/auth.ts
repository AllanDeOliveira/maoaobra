import type { FastifyRequest } from 'fastify';
import { sql } from './db.ts';

export class HttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

/** Valida o ID token do Firebase. Injetado para os testes não dependerem do emulador. */
export type VerifyToken = (token: string) => Promise<{ uid: string; phone_number?: string }>;

export type User = {
  id: string;
  name: string;
  phone: string;
  role: 'customer' | 'pro' | 'admin';
};

export async function requireUser(request: FastifyRequest, verifyToken: VerifyToken) {
  const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new HttpError(401, 'Faça login para continuar');

  const claims = await verifyToken(token).catch(() => {
    throw new HttpError(401, 'Sessão expirada. Entre de novo.');
  });
  // Só o login por celular está habilitado; token sem telefone não é nosso
  if (!claims.phone_number) throw new HttpError(401, 'Faça login com seu celular');

  // Primeiro acesso cria o usuário; os seguintes só leem (on conflict do nothing não grava)
  const [user] = await sql<User[]>`
    with created as (
      insert into users (firebase_uid, phone) values (${claims.uid}, ${claims.phone_number})
      on conflict (firebase_uid) do nothing
      returning id, name, phone, role
    )
    select * from created
    union all
    select id, name, phone, role from users where firebase_uid = ${claims.uid}
    limit 1`;
  return user as User;
}
