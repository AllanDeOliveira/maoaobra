# Imagem da API. Na raiz para o `gcloud run deploy --source .` achar sozinho
FROM node:24-slim
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY api/package.json api/
# Store e binário do pnpm saem na mesma camada (o node_modules fica com cópias, não links)
RUN pnpm install --frozen-lockfile --prod --filter @maoaobra/api --package-import-method=copy \
  && rm -rf /root/.local/share/pnpm /root/.cache
COPY api/src api/src
COPY api/migrations api/migrations
WORKDIR /app/api
ENV NODE_ENV=production
USER node
# Node 24 roda TypeScript direto (type stripping): sem etapa de build
CMD ["node", "src/server.ts"]
