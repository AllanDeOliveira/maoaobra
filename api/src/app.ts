import Fastify from 'fastify';
import { ZodError, z } from 'zod';
import { HttpError, requireUser, type VerifyToken } from './auth.ts';
import { sql } from './db.ts';

const profile = z.object({
  name: z.string().trim().min(2, 'Informe seu nome').max(80, 'Nome muito longo'),
});

export function buildApp({
  verifyToken,
  logger = true,
}: {
  verifyToken: VerifyToken;
  logger?: boolean;
}) {
  const app = Fastify({ logger, trustProxy: true });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError)
      return reply.status(400).send({ error: error.issues[0]?.message ?? 'Dados inválidos' });
    if (error instanceof HttpError)
      return reply.status(error.statusCode).send({ error: error.message });
    // Erros do Fastify com status de cliente (JSON malformado etc.)
    const status = (error as { statusCode?: number }).statusCode;
    if (status && status < 500) return reply.status(status).send({ error: 'Requisição inválida' });
    request.log.error(error);
    return reply.status(500).send({ error: 'Erro interno. Tente novamente.' });
  });

  // Tudo sob /api: o Firebase Hosting repassa /api/** ao Cloud Run, no mesmo domínio do site
  app.register(
    async (api) => {
      api.get('/health', async () => {
        await sql`select 1`;
        return { ok: true };
      });

      api.get('/me', (request) => requireUser(request, verifyToken));

      api.patch('/me', async (request) => {
        const user = await requireUser(request, verifyToken);
        const { name } = profile.parse(request.body);
        const [updated] = await sql`
          update users set name = ${name} where id = ${user.id}
          returning id, name, phone, role`;
        return updated;
      });
    },
    { prefix: '/api' },
  );

  return app;
}
