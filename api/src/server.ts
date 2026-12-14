import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { buildApp } from './app.ts';
import { migrate } from './db.ts';
import { env } from './env.ts';

initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
const auth = getAuth();

await migrate();
const app = buildApp({ verifyToken: (token) => auth.verifyIdToken(token) });
await app.listen({ port: env.PORT, host: '0.0.0.0' });
