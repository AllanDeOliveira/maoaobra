# Mão a Obra

Marketplace de serviços locais (diarista, eletricista, montador, capinador). Piloto em Cáceres/MT.
Decisões e roteiro em [docs/PLANO.md](docs/PLANO.md).

| Parte    | Tecnologia                 | Onde roda                        |
| -------- | -------------------------- | -------------------------------- |
| Web/PWA  | React + Vite (`web/`)      | Firebase Hosting                 |
| API      | Node 24 + Fastify (`api/`) | Cloud Run (`southamerica-east1`) |
| Banco    | Postgres 17 + PostGIS      | Cloud SQL                        |
| Login    | Celular + SMS              | Firebase Auth                    |
| Arquivos | Fotos                      | Firebase Storage                 |

O Hosting repassa `/api/**` para o Cloud Run, então site e API ficam no mesmo domínio (sem CORS).
O site manda o ID token do Firebase em `Authorization: Bearer`; a API valida e cria o usuário no
Postgres no primeiro acesso.

## Rodar localmente

Requisitos: Node 24, pnpm, Docker, Java 21 (emuladores do Firebase), `firebase-tools`.

```sh
pnpm install
cp api/.env.example api/.env
pnpm db:up            # Postgres na porta 5434
pnpm dev:emulators    # Auth + Storage emulados (UI em http://localhost:4000)
pnpm dev:api          # http://localhost:3333 (aplica as migrations ao subir)
pnpm dev:web          # http://localhost:5173
```

Nenhum SMS é enviado em dev: o código aparece no terminal dos emuladores e na aba Auth da UI.

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Migrations: arquivos `api/migrations/NNNN_nome.sql`, aplicados em ordem no boot da API e
registrados em `schema_migrations`. Nunca edite uma migration já aplicada; crie outra.

## Deploy (primeira vez)

Troque `PROJETO` pelo ID do projeto Firebase/GCP e rode `firebase use --add` para gravá-lo no
`.firebaserc`.

```sh
gcloud config set project PROJETO
gcloud services enable run.googleapis.com sqladmin.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com secretmanager.googleapis.com

# Banco (menor instância; cobrada por hora mesmo sem uso)
gcloud sql instances create maoaobra-db --database-version=POSTGRES_17 \
  --edition=ENTERPRISE --tier=db-f1-micro --region=southamerica-east1
gcloud sql databases create maoaobra --instance=maoaobra-db
gcloud sql users create maoaobra --instance=maoaobra-db --password='SENHA_FORTE'

# URL do banco como segredo (conexão por socket do Cloud SQL)
printf 'postgres://maoaobra:SENHA_FORTE@localhost/maoaobra?host=/cloudsql/PROJETO:southamerica-east1:maoaobra-db' |
  gcloud secrets create database-url --data-file=-
```

No console do Firebase: ativar **Authentication > Celular**, criar o bucket do **Storage** e
registrar um app web (a config vai em `web/.env.production`, ver `web/.env.example`).

## Deploy (cada versão)

```sh
# API: o Cloud Build monta a imagem pelo Dockerfile da raiz
gcloud run deploy maoaobra-api --region=southamerica-east1 --source=. \
  --add-cloudsql-instances=PROJETO:southamerica-east1:maoaobra-db \
  --set-secrets=DATABASE_URL=database-url:latest \
  --set-env-vars=FIREBASE_PROJECT_ID=PROJETO \
  --allow-unauthenticated

# Site + regras do Storage
pnpm --filter @maoaobra/web build
firebase deploy --only hosting,storage
```
