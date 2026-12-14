import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';

const env = import.meta.env;

const app = initializeApp(
  env.DEV
    ? { apiKey: 'demo', projectId: 'demo-maoaobra', authDomain: 'localhost' }
    : {
        apiKey: env.VITE_FIREBASE_API_KEY,
        authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
        appId: env.VITE_FIREBASE_APP_ID,
      },
);

export const auth = getAuth(app);
auth.languageCode = 'pt-BR';

// Em dev o código do SMS aparece no terminal do emulador (pnpm dev:emulators), sem enviar SMS
if (env.DEV) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
