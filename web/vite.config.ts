import { defineConfig } from 'vite';

// ponytail: sem @vitejs/plugin-react; o Vite já compila JSX pelo tsconfig. Recarga é página inteira.
export default defineConfig({
  // Em dev, /api vai para a API local; em produção o Firebase Hosting faz o mesmo para o Cloud Run
  server: { proxy: { '/api': 'http://localhost:3333' } },
});
