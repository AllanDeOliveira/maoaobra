import { z } from 'zod';

export const env = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    // Cloud Run injeta PORT=8080
    PORT: z.coerce.number().default(8080),
    DATABASE_URL: z.string().min(1),
    FIREBASE_PROJECT_ID: z.string().min(1),
  })
  .parse(process.env);
