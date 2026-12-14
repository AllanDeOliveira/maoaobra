# Plano — Mão a Obra

Registro das decisões de produto e arquitetura. Atualize quando uma decisão mudar.

Em 2026-11-16 o projeto recomeçou do zero (branch `v3`) aproveitando só a ideia de negócio.
Versões anteriores: tag `mvp-firebase` (v1) e branch `v2` (Expo + API própria).

## Decisões

| Tema                 | Decisão                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Objetivo             | Piloto real em **Cáceres/MT**                                                                                                                                 |
| Categorias do piloto | Diarista, eletricista, montador de móveis, capinador                                                                                                          |
| Plataforma           | **Web/PWA** responsivo e instalável, no **Firebase Hosting**. App de loja só depois do piloto                                                                 |
| Backend              | API Node 24 + Fastify no **Cloud Run**, monólito. Regra de negócio sempre na API, nunca no navegador                                                          |
| Banco                | **Cloud SQL Postgres** (PostGIS para busca por raio)                                                                                                          |
| Login                | Celular + SMS pelo **Firebase Auth**; a API valida o ID token e guarda o usuário no Postgres                                                                  |
| Arquivos             | **Firebase Storage**, com regras por usuário (`users/{uid}/...`)                                                                                              |
| Monetização (piloto) | **Modelo B:** o cliente paga uma **taxa de serviço** no app ao confirmar o pedido; o serviço é pago direto ao profissional (dinheiro, Pix, depois do serviço) |
| Taxa do gateway      | Repassada ao cliente conforme o meio de pagamento (Lei 13.455/2017), exibida como valor único por meio ("R$ X no Pix / R$ Y no cartão")                       |
| Percentual/valor     | **A definir.** Recomendação: taxa fixa por categoria, promocional no piloto, com mínimo que cubra a tarifa do gateway                                         |
| Depois do piloto     | "Pagamento protegido" opcional (split + custódia) e preço tabelado para categorias padronizáveis (diarista, frete)                                            |

## Desintermediação (cliente e profissional "irem por fora")

Todas as alavancas aprovadas. Entram no lançamento:

- Contato (telefone/endereço completo) oculto até a confirmação; antes disso, só chat no app
- Aviso (não bloqueio) quando o chat detecta telefone, "zap" ou @
- Avaliações, nota e destaque na busca contam só pedidos feitos pelo app
- "Repetir serviço" com taxa menor para o mesmo profissional
- Reembolso automático da taxa se o profissional não comparecer
- Termos de uso proibindo o desvio
- Métricas de vazamento no admin: recompra do mesmo par cliente–profissional, cancelamentos após o chat, telefones detectados por categoria

Depois do piloto: verificação de antecedentes, agendamento recorrente, penalidade a reincidentes.

## Arquitetura

```
navegador ──► Firebase Hosting ──/api/**──► Cloud Run (api/) ──► Cloud SQL
    │                                             ▲
    └── Firebase Auth (SMS) ── ID token ──────────┘ Authorization: Bearer
    └── Firebase Storage (fotos, regras por uid)
```

```
api/src/        app.ts (rotas), auth.ts (token → usuário), db.ts (conexão + migrations)
api/migrations/ SQL puro, NNNN_nome.sql, aplicado no boot
web/src/        telas React
```

Regras:
- Dinheiro em centavos (`integer`); datas em `timestamptz`; status como enum no banco.
- Transição de status com `UPDATE ... WHERE status = <esperado>` e registro em tabela de eventos.
- Webhooks de pagamento idempotentes (id do evento único).
- Quebrar `app.ts` em módulos por domínio quando passar de umas poucas rotas, não antes.

Tetos conhecidos (marcados com `ponytail:` no código):
- Migrations no boot da API → Cloud Run Job se alguma ficar lenta.
- Sem fast refresh no Vite (sem plugin React) → adicionar `@vitejs/plugin-react` se a recarga incomodar.

## Pedido (modelo B)

```
requested ──pro aceita──► accepted ──cliente confirma──► confirmed ──pro conclui──► completed
    │ pro recusa → declined     │ qualquer lado → cancelled   │ qualquer lado → cancelled
    │ cliente → cancelled                                     │ cliente, a partir do dia → no_show
```

Telefone e endereço só aparecem a partir de `confirmed`. Na fase 2, `confirmed` passa a exigir a taxa paga.

## Roteiro

| Fase                        | Entrega                                                                                                                         | Pronto quando                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **0. Fundação** ✅          | Web + API + Postgres, login por SMS (Firebase Auth), onboarding do nome, CI, Dockerfile e config de Hosting/Storage             | Login completo no navegador contra a API, com emuladores  |
| **0b. Primeiro deploy**     | Projeto GCP/Firebase, Cloud SQL, Cloud Run, Hosting, domínio                                                                    | Login com SMS real em produção                            |
| **1. Marketplace**          | Cadastro do profissional + aprovação, categorias, busca por raio, pedido + chat + máquina de estados                            | Pedido vai de solicitado a concluído entre dois celulares |
| **1b. Complementos**        | Push (Web Push), fotos de perfil/portfólio (Storage), edição de perfil do profissional, "repetir serviço"                       | Profissional é avisado de pedido novo com o app fechado   |
| **2. Taxa de serviço**      | Gateway (Pix + cartão), cobrança na confirmação, webhook idempotente, reembolso automático, liberação do contato após pagamento | Fluxo com dinheiro no sandbox, incluindo reembolso        |
| **3. Confiança e operação** | Avaliações, painel admin (aprovações, pedidos, métricas de vazamento), LGPD (termos, exportar/apagar dados)                     | Admin opera o piloto sem acessar o banco                  |
| **4. Piloto**               | Beta fechado em Cáceres com profissionais recrutados um a um                                                                    | Primeiros pedidos reais pagos                             |

## Pendências fora do código

- Escolher gateway (comparar tarifas de Pix e cartão; Asaas, Pagar.me, Mercado Pago)
- Custo do SMS do Firebase Auth por login no Brasil (cobrado por verificação acima da cota)
- Definir valor da taxa por categoria (precisa do preço típico de cada serviço em Cáceres)
- Validação contábil/jurídica: nota fiscal da taxa, termos de uso, política de cancelamento
- Decidir se reaproveita o projeto Firebase do v1 (`maoaobra-51218`) ou cria um novo
